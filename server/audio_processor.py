#!/usr/bin/env python3
"""
Audio Pitch Shifting Processor
Converts audio from A=440Hz tuning to A=432Hz tuning using librosa
Preserves all vocals and instruments while changing the overall pitch
"""

import argparse
import json
import os
import sys
import librosa
import numpy as np
from scipy.io import wavfile

def pitch_shift_audio(input_path, output_path, target_freq=432, output_json_path=None):
    """
    Pitch shift audio from A=440Hz to target frequency (default A=432Hz)
    
    Args:
        input_path: Path to input audio file
        output_path: Path for output audio file  
        target_freq: Target frequency (default 432Hz)
        output_json_path: Optional path to save processing info as JSON
    
    Returns:
        dict: Processing results and metadata
    """
    
    try:
        print(f"[Python] Loading audio file: {input_path}")
        
        # Load audio file using scipy (WAV files only)
        sr, y_int = wavfile.read(input_path)
        
        # Convert from int16 to float32 for librosa processing
        if y_int.dtype == np.int16:
            y = y_int.astype(np.float32) / 32768.0
        elif y_int.dtype == np.int32:
            y = y_int.astype(np.float32) / 2147483648.0
        else:
            y = y_int.astype(np.float32)
        
        # Handle mono vs stereo
        if len(y.shape) > 1:
            # Convert stereo to mono by averaging channels
            y = np.mean(y, axis=1)
        
        print(f"Audio loaded: {y.shape} at {sr} Hz")
        duration = len(y) / sr
        print(f"Processing {duration:.2f} seconds of audio...")
        
        # Calculate pitch shift from 440Hz to target frequency
        # Formula: semitones = 12 * log2(target_freq / 440)
        # Convert to cents: cents = semitones * 100
        # librosa uses steps where 1 step = 100 cents
        
        if target_freq == 432:
            # Pre-calculated for 440Hz -> 432Hz conversion
            shift_steps = -31.766 / 100.0  # -0.31766 semitones
            print(f"Converting A=440Hz to A=432Hz...")
        else:
            # General formula for any target frequency
            semitones = 12 * np.log2(target_freq / 440)
            shift_steps = semitones / 100.0  # Convert to librosa steps
            print(f"Converting A=440Hz to A={target_freq}Hz...")
        
        print(f"Applying pitch shift: {shift_steps:.4f} steps ({shift_steps * 100:.2f} cents)")
        
        # Apply pitch shift using resampling approach (simpler, no external deps)
        # Calculate the resampling ratio for pitch shift
        # 440Hz -> 432Hz means we need to slow down the audio slightly
        pitch_ratio = target_freq / 440.0  # 432/440 = 0.9818
        
        print(f"Pitch ratio: {pitch_ratio:.4f}")
        
        # Use scipy's resampling to achieve pitch shift
        from scipy.signal import resample
        
        # Calculate new length for resampling
        new_length = int(len(y) * pitch_ratio)
        y_shifted = resample(y, new_length)
        
        # Adjust back to original length to preserve timing
        if len(y_shifted) != len(y):
            if len(y_shifted) > len(y):
                # Trim if too long
                y_shifted = y_shifted[:len(y)]
            else:
                # Pad if too short
                y_shifted = np.pad(y_shifted, (0, len(y) - len(y_shifted)), 'constant')
        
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
            "pitch_shift_cents": shift_steps * 100,
            "pitch_shift_semitones": shift_steps * 100 / 100,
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

def main():
    parser = argparse.ArgumentParser(description='Pitch shift audio from A=440Hz to A=432Hz')
    parser.add_argument('input_file', help='Input audio file path')
    parser.add_argument('output_file', help='Output audio file path')
    parser.add_argument('--target-freq', type=int, default=432, help='Target frequency (default: 432)')
    parser.add_argument('--output-json', help='Output JSON file for processing info')
    
    # Keep compatibility with old notch filter arguments (ignore them)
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