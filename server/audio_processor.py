#!/usr/bin/env python3
"""
Audio Pitch Shifting Processor
Converts audio from A=440Hz tuning to A=432Hz tuning
Supports MP3, WAV, M4A, FLAC and other audio formats using ffmpeg
Preserves all vocals and instruments while changing the overall pitch
"""

import argparse
import json
import os
import sys
import subprocess
import tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample

def convert_to_wav_with_ffmpeg(input_path, output_wav_path):
    """
    Convert any audio format to WAV using ffmpeg
    """
    try:
        cmd = [
            'ffmpeg', '-i', input_path,
            '-ar', '44100',  # 44.1kHz sample rate
            '-ac', '1',      # Convert to mono
            '-y',            # Overwrite output
            output_wav_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode == 0:
            print(f"✅ Successfully converted to WAV using ffmpeg")
            return True
        else:
            print(f"❌ ffmpeg conversion failed: {result.stderr}")
            return False
    except Exception as e:
        print(f"❌ ffmpeg conversion error: {e}")
        return False

def pitch_shift_audio(input_path, output_path, target_freq=432, output_json_path=None):
    """
    Pitch shift audio from A=440Hz to target frequency (default A=432Hz)
    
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
        
        # Check if input is already WAV, otherwise convert
        if not input_path.lower().endswith('.wav'):
            # Create temporary WAV file
            temp_wav = tempfile.mktemp(suffix='.wav')
            print(f"Converting {input_path} to WAV format...")
            
            if not convert_to_wav_with_ffmpeg(input_path, temp_wav):
                raise Exception("Failed to convert audio to WAV format")
            
            wav_path = temp_wav
        else:
            wav_path = input_path
        
        # Load audio using scipy
        sr, y_int = wavfile.read(wav_path)
        
        # Convert to float32 for processing
        if y_int.dtype == np.int16:
            y = y_int.astype(np.float32) / 32768.0
        elif y_int.dtype == np.int32:
            y = y_int.astype(np.float32) / 2147483648.0
        else:
            y = y_int.astype(np.float32)
        
        # Handle stereo by averaging channels
        if len(y.shape) > 1:
            y = np.mean(y, axis=1)
        
        print(f"✅ Audio loaded: {y.shape} at {sr} Hz")
        duration = len(y) / sr
        print(f"Processing {duration:.2f} seconds of audio...")
        
        # Calculate pitch shift from 440Hz to target frequency
        if target_freq == 432:
            print(f"Converting A=440Hz to A=432Hz...")
        else:
            print(f"Converting A=440Hz to A={target_freq}Hz...")
        
        # Calculate the resampling ratio for pitch shift
        # 440Hz -> 432Hz means we need to slow down the audio slightly
        pitch_ratio = target_freq / 440.0  # 432/440 = 0.9818
        print(f"Pitch ratio: {pitch_ratio:.4f}")
        
        # Use scipy's resampling to achieve pitch shift
        new_length = int(len(y) * pitch_ratio)
        y_shifted = resample(y, new_length)
        
        # Adjust back to original length to preserve timing
        if len(y_shifted) != len(y):
            if len(y_shifted) > len(y):
                # Trim if too long
                y_shifted = y_shifted[:len(y)]
            else:
                # Pad if too short
                padding_needed = len(y) - len(y_shifted)
                y_shifted = np.pad(y_shifted, (0, padding_needed), 'constant')
        
        print(f"✅ Pitch shifting completed!")
        print(f"Saving processed audio: {output_path}")
        
        # Save the pitch-shifted audio using scipy
        # Convert from float to int16 for WAV format
        y_int16 = (y_shifted * 32767).astype(np.int16)
        wavfile.write(output_path, sr, y_int16)
        
        # Calculate final duration
        final_duration = len(y_shifted) / sr
        
        print(f"✅ Audio processing completed successfully!")
        print(f"Duration preserved: {duration:.2f}s → {final_duration:.2f}s")
        print(f"Shape preserved: {y.shape} → {y_shifted.shape}")
        print(f"Converted from A=440Hz to A={target_freq}Hz tuning")
        
        # Save processing info
        processing_info = {
            "original_duration": duration,
            "final_duration": final_duration,
            "sample_rate": int(sr),
            "original_shape": list(y.shape),
            "final_shape": list(y_shifted.shape),
            "target_frequency": target_freq,
            "pitch_ratio": pitch_ratio,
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
        # Clean up temporary WAV file
        if temp_wav and os.path.exists(temp_wav):
            try:
                os.remove(temp_wav)
                print(f"🧹 Cleaned up temporary file")
            except:
                pass

def main():
    parser = argparse.ArgumentParser(description='Pitch shift audio from A=440Hz to A=432Hz')
    parser.add_argument('input_file', help='Input audio file path (MP3, WAV, M4A, FLAC, etc.)')
    parser.add_argument('output_file', help='Output audio file path (WAV format)')
    parser.add_argument('--target-freq', type=int, default=432, help='Target frequency (default: 432)')
    parser.add_argument('--output-json', help='Output JSON file for processing info')
    
    # Keep compatibility with old arguments (ignore them)
    parser.add_argument('--max-harmonics', type=int, help='Ignored (compatibility)')
    parser.add_argument('--q-factor', type=float, help='Ignored (compatibility)')
    parser.add_argument('--injection-gain', type=float, help='Ignored (compatibility)')
    
    args = parser.parse_args()
    
    # Check if input file exists
    if not os.path.exists(args.input_file):
        print(f"❌ Error: Input file '{args.input_file}' not found")
        sys.exit(1)
    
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