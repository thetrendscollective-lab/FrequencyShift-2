#!/usr/bin/env python3
"""
Audio Pitch Shifting Processor using pydub - Enhanced Version
Converts audio from A=440Hz tuning to A=432Hz tuning
Supports MP3, WAV, M4A, FLAC and other audio formats
Preserves all vocals and instruments while changing the overall pitch
"""

import argparse
import json
import os
import sys
import subprocess
import tempfile
from pydub import AudioSegment

def ensure_ffmpeg():
    """Ensure ffmpeg is available, install if missing"""
    try:
        subprocess.run(["ffmpeg", "-version"], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        print("✅ ffmpeg is available")
        return True
    except Exception:
        print("⚠️ ffmpeg not found, attempting to install...")
        try:
            subprocess.run(["apt-get", "install", "-y", "ffmpeg"], check=True)
            print("✅ ffmpeg installed successfully")
            return True
        except Exception as e:
            print(f"❌ Failed to install ffmpeg: {e}")
            return False

def pitch_shift_audio(input_path, output_path, target_freq=432, output_json_path=None):
    """
    Pitch shift audio from A=440Hz to target frequency (default A=432Hz)
    Enhanced version with WAV conversion for better reliability
    
    Args:
        input_path: Path to input audio file (MP3, WAV, M4A, FLAC, etc.)
        output_path: Path for output audio file  
        target_freq: Target frequency (default 432Hz)
        output_json_path: Optional path to save processing info as JSON
    
    Returns:
        dict: Processing results and metadata
    """
    
    temp_wav = None
    try:
        print(f"[Python] Loading audio file: {input_path}")
        
        # --- Step 1: Ensure ffmpeg is available ---
        if not ensure_ffmpeg():
            raise Exception("ffmpeg is required but not available")
        
        # --- Step 2: Check input file exists ---
        if not os.path.exists(input_path):
            raise FileNotFoundError(f"Could not find {input_path}")
        
        # --- Step 3: Convert to WAV (more reliable for resampling) ---
        temp_wav = tempfile.mktemp(suffix='.wav')
        print(f"Converting to WAV for reliable processing...")
        try:
            result = subprocess.run([
                "ffmpeg", "-y", "-i", input_path, 
                "-acodec", "pcm_s16le", "-ar", "44100", "-ac", "2",
                temp_wav
            ], check=True, capture_output=True, text=True)
            print(f"✅ Successfully converted to WAV")
        except subprocess.CalledProcessError as e:
            print(f"❌ ffmpeg conversion failed:")
            print(f"Command: {e.cmd}")
            print(f"Return code: {e.returncode}")
            print(f"Stdout: {e.stdout}")
            print(f"Stderr: {e.stderr}")
            # Try direct pydub loading instead
            print("Trying direct pydub loading without WAV conversion...")
            temp_wav = input_path
        
        # --- Step 4: Load audio with pydub ---
        song = AudioSegment.from_file(temp_wav)
        print(f"✅ Successfully loaded audio using pydub")
        print(f"Audio loaded: duration={len(song)}ms, frame_rate={song.frame_rate}Hz, channels={song.channels}")
        
        duration_seconds = len(song) / 1000.0
        print(f"Processing {duration_seconds:.2f} seconds of audio...")
        
        # --- Step 5: Apply FFmpeg pitch shifting (preserves song quality) ---
        print(f"Converting A=440Hz to A={target_freq}Hz using FFmpeg...")
        print(f"Pitch ratio: {target_freq/440.0:.4f}")
        
        # Use proper FFmpeg pitch shifting that preserves music quality
        # Formula: asetrate=SR*T/440,aresample=SR,atempo=440/T
        sample_rate = 48000  # Use stable 48kHz for processing
        output_temp = tempfile.mktemp(suffix='.wav')
        
        ffmpeg_cmd = [
            "ffmpeg", "-y", "-i", temp_wav,
            "-af", f"asetrate={sample_rate}*{target_freq}/440,aresample={sample_rate},atempo=440/{target_freq}",
            output_temp
        ]
        
        print(f"FFmpeg command: {' '.join(ffmpeg_cmd)}")
        
        try:
            result = subprocess.run(ffmpeg_cmd, check=True, capture_output=True, text=True)
            print(f"✅ Applied pitch shift using FFmpeg (preserves song quality)")
            
            # Load the processed audio to get metadata
            song_processed = AudioSegment.from_file(output_temp)
            print(f"✅ Processed audio loaded: duration={len(song_processed)}ms, frame_rate={song_processed.frame_rate}Hz")
            
        except subprocess.CalledProcessError as e:
            print(f"❌ FFmpeg pitch shifting failed:")
            print(f"Command: {e.cmd}")
            print(f"Return code: {e.returncode}")
            print(f"Stdout: {e.stdout}")
            print(f"Stderr: {e.stderr}")
            raise Exception(f"FFmpeg pitch shifting failed: {e.stderr}")
        
        # --- Step 8: Export result ---
        print(f"Saving processed audio: {output_path}")
        
        # Determine output format from file extension
        output_format = "wav"
        if output_path.lower().endswith('.mp3'):
            output_format = "mp3"
        elif output_path.lower().endswith('.wav'):
            output_format = "wav"
        elif output_path.lower().endswith('.m4a'):
            output_format = "m4a"
        elif output_path.lower().endswith('.flac'):
            output_format = "flac"
        
        song_432.export(output_path, format=output_format)
        
        # Calculate final duration
        final_duration_seconds = len(song_432) / 1000.0
        
        print(f"✅ Audio processing completed successfully!")
        print(f"Duration: {duration_seconds:.2f}s → {final_duration_seconds:.2f}s")
        print(f"Converted from A=440Hz to A={target_freq}Hz tuning")
        print(f"✅ Done! Your retuned file is saved as {output_path}")
        
        # Save processing info
        processing_info = {
            "original_duration": duration_seconds,
            "final_duration": final_duration_seconds,
            "original_frame_rate": song.frame_rate,
            "new_frame_rate": new_rate,
            "final_frame_rate": 44100,
            "target_frequency": target_freq,
            "pitch_ratio": target_freq / 440.0,
            "channels": song.channels,
            "output_format": output_format,
            "success": True
        }
        
        if output_json_path:
            with open(output_json_path, 'w') as f:
                json.dump(processing_info, f, indent=2)
            print(f"Processing info saved to: {output_json_path}")
        
        print(f"🎵 Pitch shifting complete!")
        print(f"Input: {input_path}")
        print(f"Output: {output_path}")
        print(f"Converted: A=440Hz → A={target_freq}Hz")
        
        return processing_info
        
    except Exception as e:
        error_msg = f"Error during pitch shifting: {str(e)}"
        print(f"❌ {error_msg}")
        
        error_info = {
            "success": False,
            "error": error_msg,
            "target_frequency": target_freq
        }
        
        if output_json_path:
            with open(output_json_path, 'w') as f:
                json.dump(error_info, f, indent=2)
        
        return error_info
    
    finally:
        # Clean up temporary WAV file (but not if it's the original input)
        if temp_wav and temp_wav != input_path and os.path.exists(temp_wav):
            try:
                os.remove(temp_wav)
                print(f"🧹 Cleaned up temporary file")
            except:
                pass

def main():
    parser = argparse.ArgumentParser(description='Pitch shift audio from A=440Hz to A=432Hz')
    parser.add_argument('input_file', help='Input audio file path (MP3, WAV, M4A, FLAC, etc.)')
    parser.add_argument('output_file', help='Output audio file path')
    parser.add_argument('--target-freq', type=int, default=432, help='Target frequency (default: 432)')
    parser.add_argument('--output-json', help='Output JSON file for processing info')
    
    # Keep compatibility with old arguments (ignore them)
    parser.add_argument('--max-harmonics', type=int, help='Ignored (compatibility)')
    parser.add_argument('--q-factor', type=float, help='Ignored (compatibility)')
    parser.add_argument('--injection-gain', type=float, help='Ignored (compatibility)')
    
    args = parser.parse_args()
    
    # Process the audio
    result = pitch_shift_audio(
        args.input_file,
        args.output_file,
        args.target_freq,
        args.output_json
    )
    
    # Exit with appropriate code
    if result["success"]:
        sys.exit(0)
    else:
        sys.exit(1)

if __name__ == "__main__":
    main()