import os
import time
import uuid
from google.cloud import texttospeech
from backend.config import get_settings
from backend.utils.logger import logger

VOICE_MAP = {
    "ta": {
        "Chirp3-HD": {"language_code": "ta-IN", "name": "ta-IN-Standard-C"},  # male
        "Neural2":   {"language_code": "ta-IN", "name": "ta-IN-Standard-C"},  # male
        "Standard":  {"language_code": "ta-IN", "name": "ta-IN-Standard-C"},  # male
    },
    "en": {
        "Chirp3-HD": {"language_code": "en-IN", "name": "en-IN-Standard-C"},  # male
        "Neural2":   {"language_code": "en-IN", "name": "en-IN-Standard-C"},  # male
        "Standard":  {"language_code": "en-IN", "name": "en-IN-Standard-C"},  # male
    },
    "hi": {
        "Chirp3-HD": {"language_code": "hi-IN", "name": "hi-IN-Standard-C"},  # male
        "Neural2":   {"language_code": "hi-IN", "name": "hi-IN-Standard-C"},  # male
        "Standard":  {"language_code": "hi-IN", "name": "hi-IN-Standard-C"},  # male
    },
}

AUDIO_OUTPUT_DIR = os.path.join(
    os.path.dirname(__file__), "..", "..", "frontend", "static", "audio"
)


def synthesize(text: str, language: str, tts_quality: str = "Chirp3-HD", voice_gender: str = "male") -> dict:
    """Convert text to speech and save as MP3. tts_quality: Chirp3-HD | Neural2 | Standard"""
    is_female = voice_gender == "female"
    lang_voices = VOICE_MAP.get(language, VOICE_MAP["en"])
    voice_config = lang_voices.get(tts_quality, lang_voices["Chirp3-HD"]).copy()

    if is_female:
        if language == "ta":
            voice_config["name"] = "ta-IN-Standard-A"
        elif language == "ml":
            voice_config["name"] = "ml-IN-Standard-A"
        elif language == "hi":
            voice_config["name"] = "hi-IN-Standard-A"
        else:
            voice_config["name"] = "en-IN-Standard-A"
    else:
        if language == "ta":
            voice_config["name"] = "ta-IN-Standard-B"
        elif language == "ml":
            voice_config["name"] = "ml-IN-Standard-B"
        elif language == "hi":
            voice_config["name"] = "hi-IN-Standard-B"
        else:
            voice_config["name"] = "en-IN-Standard-B"

    os.makedirs(AUDIO_OUTPUT_DIR, exist_ok=True)

    try:
        from google.api_core.client_options import ClientOptions
        settings = get_settings()
        client_opts = ClientOptions(api_key=settings.google_tts_api_key) if settings.google_tts_api_key else None
        client = texttospeech.TextToSpeechClient(client_options=client_opts)

        synthesis_input = texttospeech.SynthesisInput(text=text)
        voice = texttospeech.VoiceSelectionParams(
            language_code=voice_config["language_code"],
            name=voice_config["name"],
            # SSML gender not used when voice name is explicitly specified
            ssml_gender=texttospeech.SsmlVoiceGender.SSML_VOICE_GENDER_UNSPECIFIED,
        )
        audio_config = texttospeech.AudioConfig(
            audio_encoding=texttospeech.AudioEncoding.MP3
        )

        t0 = time.perf_counter()
        response = client.synthesize_speech(
            input=synthesis_input,
            voice=voice,
            audio_config=audio_config,
        )
        duration_ms = int((time.perf_counter() - t0) * 1000)

        filename = f"{uuid.uuid4()}.mp3"
        file_path = os.path.join(AUDIO_OUTPUT_DIR, filename)
        with open(file_path, "wb") as f:
            f.write(response.audio_content)

        chars = len(text)
        voice_name = voice_config["name"]
        # Rate per character: Chirp3-HD=$0.000030, Standard=$0.000004
        if "Chirp3-HD" in voice_name:
            rate = 0.000030
        elif "Studio" in voice_name:
            rate = 0.000160
        elif "Neural2" in voice_name or "Wavenet" in voice_name:
            rate = 0.000016
        else:
            rate = 0.000004  # Standard
        cost = chars * rate
        logger.info(
            f"[TTS] Google {voice_name} | chars={chars} | {duration_ms}ms | cost=${cost:.6f}"
        )
        return {
            "audio_url":   f"/static/audio/{filename}",
            "tts_chars":   chars,
            "tts_voice":   voice_name,
            "duration_ms": duration_ms,
        }

    except Exception as e:
        logger.error(f"Google TTS synthesis failed: {e}. Trying TikTok TTS fallback...")
        try:
            if language.startswith('en'):
                import requests
                import base64
                tiktok_voice = 'en_us_001' if voice_gender == 'female' else 'en_us_006'
                t0 = time.perf_counter()
                response = requests.post(
                    "https://tiktok-tts.weilnet.workers.dev/api/generation",
                    json={"text": text.strip(), "voice": tiktok_voice}
                )
                if response.status_code == 200:
                    result = response.json()
                    if result.get("success") and result.get("data"):
                        filename = f"{uuid.uuid4()}.mp3"
                        file_path = os.path.join(AUDIO_OUTPUT_DIR, filename)
                        audio_data = base64.b64decode(result["data"])
                        with open(file_path, "wb") as f:
                            f.write(audio_data)
                        duration_ms = int((time.perf_counter() - t0) * 1000)
                        logger.info(f"[TTS Fallback] TikTok {tiktok_voice} | chars={len(text)} | {duration_ms}ms")
                        return {
                            "audio_url": f"/static/audio/{filename}",
                            "tts_chars": len(text),
                            "tts_voice": tiktok_voice,
                            "duration_ms": duration_ms,
                        }
                    else:
                        logger.error(f"TikTok TTS fallback failed: {result}")
                else:
                    logger.error(f"TikTok TTS fallback HTTP error: {response.status_code}")
        except Exception as fallback_error:
            logger.error(f"TikTok TTS fallback failed with exception: {fallback_error}")
        
        # Last resort - Google Translate
        try:
            import requests
            import urllib.parse
            url = f"https://translate.google.com/translate_tts?ie=UTF-8&q={urllib.parse.quote(text.strip())}&tl={language}&client=tw-ob"
            t0 = time.perf_counter()
            response = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'})
            if response.status_code == 200:
                filename = f"{uuid.uuid4()}.mp3"
                file_path = os.path.join(AUDIO_OUTPUT_DIR, filename)
                with open(file_path, "wb") as f:
                    f.write(response.content)
                duration_ms = int((time.perf_counter() - t0) * 1000)
                logger.info(f"[TTS Fallback] Google Translate | chars={len(text)} | {duration_ms}ms")
                return {
                    "audio_url": f"/static/audio/{filename}",
                    "tts_chars": len(text),
                    "tts_voice": "Google Translate",
                    "duration_ms": duration_ms,
                }
        except Exception as final_err:
            logger.error(f"Google Translate fallback failed: {final_err}")
            
        raise e
