'use client';
// التدقيق الأدق: Vosk الأوفلاين (نفس الموديل اللي في public/asr) كرأي ثاني جنب Whisper.
// علاش: Whisper يطبّع النطق الغالط (ladder → letter)، وVosk أقسى ويرجّع اللي سمعه فعلًا.
// الموديل ٤١ ميغا: ما ينزّلش لوحدو — زر مرة وحدة، وبعدها يبقى مخزّن ويشتغل في كل تسجيل.
import {modelCached, downloadModel, transcribeDetailed, MODEL_BYTES, MODEL_MB} from './offline-asr';

export {MODEL_BYTES, MODEL_MB};

export async function voskReady(): Promise<boolean> {
  try { return await modelCached(); } catch { return false; }
}

// نص Vosk لتسجيل واحد، ولا null إذا الموديل ماشي محمّل / المحرّك ما خدمش.
export async function voskText(blob: Blob): Promise<string | null> {
  try {
    if (!(await modelCached())) return null;
    for (const gain of [1, 2.5]) {
      const r = await transcribeDetailed(blob, { gain });
      if (r.ok && r.text.trim()) return r.text.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export async function voskDownload(onPct: (p: number) => void): Promise<boolean> {
  try { return await downloadModel(onPct); } catch { return false; }
}
