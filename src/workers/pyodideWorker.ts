// src/workers/pyodideWorker.ts
// PyGrade UTU - CPython 3.11+ WebAssembly Sandbox Runner via Pyodide

export interface WorkerTestCase {
  id: number;
  isPublic: boolean;
  category: string;
  input: string;
  expectedOutput: string;
  description: string;
}

export interface WorkerTestCaseResult {
  testCaseId: number;
  isPublic: boolean;
  category: string;
  description: string;
  passed: boolean;
  status: 'ACCEPTED' | 'WRONG ANSWER' | 'SYNTAX ERROR' | 'RUNTIME ERROR' | 'TIME LIMIT EXCEEDED';
  input: string;
  expectedOutput: string;
  actualOutput: string;
  executionTimeMs: number;
  errorMessage?: string;
  promptContaminated?: boolean;
}

export interface WorkerRunResult {
  id: string;
  verdict: 'ACCEPTED' | 'WRONG ANSWER' | 'SYNTAX ERROR' | 'RUNTIME ERROR' | 'TIME LIMIT EXCEEDED';
  score: number;
  passedCount: number;
  totalCount: number;
  executionTimeMs: number;
  diagnosis: string;
  testResults: WorkerTestCaseResult[];
  mode: 'sample' | 'submit';
}

let pyodideInstance: any = null;
let isInitializing = false;
let initPromise: Promise<any> | null = null;

async function initPyodide(): Promise<any> {
  if (pyodideInstance) return pyodideInstance;
  if (initPromise) return initPromise;

  isInitializing = true;
  postMessage({ type: 'STATUS', status: 'loading', message: 'Mengunduh & memuat runtime CPython 3.11 WebAssembly...' });

  initPromise = (async () => {
    try {
      // Import Pyodide ESM dari CDN
      // @ts-expect-error CDN import
      const { loadPyodide } = await import('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.mjs');
      pyodideInstance = await loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
      });

      // Siapkan Python test harness runner sekali di memori
      await pyodideInstance.runPythonAsync(`
import sys
import io
import builtins
import traceback

def __pygrade_execute(code_str, stdin_str):
    # Setup stdin
    sys.stdin = io.StringIO(stdin_str)
    
    # Intercept stdout dan stderr
    stdout_capture = io.StringIO()
    stderr_capture = io.StringIO()
    old_stdout = sys.stdout
    old_stderr = sys.stderr
    sys.stdout = stdout_capture
    sys.stderr = stderr_capture

    # Pantau apakah mahasiswa memanggil input("prompt...")
    prompts_called = []
    original_input = builtins.input
    def tracked_input(prompt=''):
        if prompt:
            prompts_called.append(str(prompt))
        return original_input(prompt)

    builtins.input = tracked_input

    error_type = None
    error_msg = None
    line_number = None

    globals_env = {
        '__name__': '__main__',
        '__builtins__': builtins,
    }

    try:
        compiled = compile(code_str, 'solusi.py', 'exec')
        exec(compiled, globals_env)
    except SyntaxError as e:
        error_type = 'SYNTAX ERROR'
        line_number = e.lineno
        error_msg = f"SyntaxError pada baris {e.lineno}: {e.msg}"
    except Exception as e:
        error_type = 'RUNTIME ERROR'
        exc_type, exc_val, exc_tb = sys.exc_info()
        tb_list = traceback.extract_tb(exc_tb)
        user_frames = [f for f in tb_list if f.filename == 'solusi.py']
        if user_frames:
            line_number = user_frames[-1].lineno
        exc_name = type(e).__name__
        error_msg = f"{exc_name} pada baris {line_number or '?'}: {str(e)}"
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        builtins.input = original_input

    return {
        'output': stdout_capture.getvalue(),
        'error_type': error_type,
        'error_msg': error_msg,
        'line_number': line_number,
        'prompts': prompts_called
    }
`);

      postMessage({
        type: 'STATUS',
        status: 'ready',
        message: 'CPython 3.11 WebAssembly Sandbox Aktif',
      });
      return pyodideInstance;
    } catch (err: any) {
      postMessage({
        type: 'STATUS',
        status: 'error',
        message: `Gagal memuat Pyodide: ${err?.message || String(err)}`,
      });
      throw err;
    } finally {
      isInitializing = false;
    }
  })();

  return initPromise;
}

// Handler pesan masuk dari main thread
self.onmessage = async (e: MessageEvent) => {
  const data = e.data;
  if (!data) return;

  if (data.type === 'INIT') {
    try {
      await initPyodide();
    } catch (err) {
      console.error('Inisialisasi Pyodide gagal:', err);
    }
    return;
  }

  if (data.type === 'RUN') {
    const { id, code, testCases, mode } = data as {
      id: string;
      code: string;
      testCases: WorkerTestCase[];
      mode: 'sample' | 'submit';
    };

    try {
      const py = await initPyodide();
      const testResults: WorkerTestCaseResult[] = [];
      let totalExecutionTime = 0;
      let firstSyntaxError: string | null = null;
      let firstRuntimeError: string | null = null;
      let hasPromptContamination = false;

      for (const tc of testCases) {
        const start = performance.now();
        
        // Eksekusi kode melalui helper Python
        const execFn = py.globals.get('__pygrade_execute');
        const pyResult = execFn(code, tc.input);
        const resultDict = pyResult.toJs ? pyResult.toJs({ dict_converter: Object.fromEntries }) : pyResult;
        
        // Bebaskan proxy objek Pyodide jika ada
        if (typeof pyResult.destroy === 'function') {
          pyResult.destroy();
        }

        const elapsed = Math.round(performance.now() - start);
        totalExecutionTime += elapsed;

        const rawOutput = (resultDict.output || '').toString();
        const errorType = resultDict.error_type;
        const errorMsg = resultDict.error_msg;
        const prompts: string[] = Array.isArray(resultDict.prompts) ? resultDict.prompts : [];
        const isPromptUsed = prompts.length > 0;

        if (isPromptUsed) {
          hasPromptContamination = true;
        }

        // Normalisasi output
        const normalizedActual = rawOutput.replace(/\r\n/g, '\n').trim();
        const normalizedExpected = tc.expectedOutput.replace(/\r\n/g, '\n').trim();

        if (errorType === 'SYNTAX ERROR') {
          if (!firstSyntaxError) firstSyntaxError = errorMsg;
          testResults.push({
            testCaseId: tc.id,
            isPublic: tc.isPublic,
            category: tc.category,
            description: tc.description,
            passed: false,
            status: 'SYNTAX ERROR',
            input: tc.isPublic ? tc.input : '',
            expectedOutput: tc.isPublic ? tc.expectedOutput : '',
            actualOutput: '',
            executionTimeMs: elapsed,
            errorMessage: tc.isPublic
              ? errorMsg
              : `Gagal pada kasus uji (${tc.category}): Terdapat kesalahan sintaks Python.`,
          });
          continue;
        }

        if (errorType === 'RUNTIME ERROR') {
          if (!firstRuntimeError) firstRuntimeError = errorMsg;
          testResults.push({
            testCaseId: tc.id,
            isPublic: tc.isPublic,
            category: tc.category,
            description: tc.description,
            passed: false,
            status: 'RUNTIME ERROR',
            input: tc.isPublic ? tc.input : '',
            expectedOutput: tc.isPublic ? tc.expectedOutput : '',
            actualOutput: normalizedActual,
            executionTimeMs: elapsed,
            errorMessage: tc.isPublic
              ? errorMsg
              : `Gagal pada kasus uji (${tc.category}): Terjadi kesalahan eksekusi runtime. Periksa kesesuaian tipe data dan batasan operasi.`,
          });
          continue;
        }

        // Verifikasi hasil output
        const isMatch = normalizedActual === normalizedExpected;

        testResults.push({
          testCaseId: tc.id,
          isPublic: tc.isPublic,
          category: tc.category,
          description: tc.description,
          passed: isMatch,
          status: isMatch ? 'ACCEPTED' : 'WRONG ANSWER',
          input: tc.isPublic ? tc.input : '',
          expectedOutput: tc.isPublic ? tc.expectedOutput : '',
          actualOutput: tc.isPublic ? normalizedActual : '',
          executionTimeMs: elapsed,
          promptContaminated: isPromptUsed,
          errorMessage: isMatch
            ? undefined
            : tc.isPublic
            ? (isPromptUsed
                ? `Output berbeda karena teks prompt input('${prompts[0]}') ikut tercetak ke terminal. Gunakan input() tanpa teks.`
                : `Output yang dihasilkan (${normalizedActual || 'kosong'}) tidak sesuai dengan output yang diharapkan.`)
            : (isPromptUsed
                ? `Gagal pada kasus uji tersembunyi (${tc.category}): Terdeteksi teks prompt di dalam input(...). Hapus teks di dalam kurung input().`
                : `Gagal pada kasus uji tersembunyi #${tc.id} (${tc.category}): Periksa kembali logika perhitungan untuk variasi input/kondisi batas.`),
        });
      }

      // Hitung metrik skor & verdict
      const passedCount = testResults.filter((r) => r.passed).length;
      const totalCount = testResults.length;
      const score = Math.round((passedCount / totalCount) * 100);

      let verdict: WorkerRunResult['verdict'] = 'ACCEPTED';
      let diagnosis = '';

      if (firstSyntaxError) {
        verdict = 'SYNTAX ERROR';
        diagnosis = `Terdapat kesalahan sintaks Python: ${firstSyntaxError}. Periksa kembali tanda kurung, titik dua (:), atau penulisan kata kunci.`;
      } else if (firstRuntimeError && passedCount === 0) {
        verdict = 'RUNTIME ERROR';
        diagnosis = `Program terhenti karena galat saat dijalankan: ${firstRuntimeError}. Periksa konversi tipe data atau akses indeks.`;
      } else if (score === 100) {
        verdict = 'ACCEPTED';
        diagnosis =
          mode === 'sample'
            ? 'Hebat! Solusi Anda berhasil lolos seluruh Public Test Case dengan format output persis sesuai.'
            : 'Sempurna! Solusi Anda berhasil lolos seluruh Public dan Hidden Test Cases (100/100).';
      } else {
        verdict = 'WRONG ANSWER';
        if (hasPromptContamination) {
          diagnosis =
            'Peringatan Output: Kode Anda mencetak teks prompt input (seperti input("...")) yang merusak kecocokan output auto-grader. Ubah seluruh pemanggilan input() tanpa teks di dalam tanda kurung.';
        } else {
          diagnosis = `Program berhasil berjalan, namun hanya menyelesaikan ${passedCount} dari ${totalCount} kasus uji (${score} poin). Periksa kembali kasus batas atau logika percabangan/perulangan Anda.`;
        }
      }

      const runResult: WorkerRunResult = {
        id,
        verdict,
        score,
        passedCount,
        totalCount,
        executionTimeMs: totalExecutionTime,
        diagnosis,
        testResults,
        mode,
      };

      postMessage({
        type: 'RUN_RESULT',
        result: runResult,
      });
    } catch (fatalErr: any) {
      postMessage({
        type: 'RUN_ERROR',
        id,
        message: fatalErr?.message || String(fatalErr),
      });
    }
  }
};
