#!/usr/bin/env python3
"""
Audio Pitch Shifting Processor using pydub
Converts audio from A=440Hz tuning to A=432Hz tuning
Supports MP3, WAV, M4A, FLAC and other audio formats
Preserves all vocals and instruments while changing the overall pitch
"""

import argparse
import json
import os
import sys
from pydub import AudioSegment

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
    
    try:
        print(f"[Python] Loading audio file: {input_path}")
        
        # --- Step 1: Load your audio file ---
        song = AudioSegment.from_file(input_path)
        print(f"✅ Successfully loaded audio using pydub")
        print(f"Audio loaded: duration={len(song)}ms, frame_rate={song.frame_rate}Hz, channels={song.channels}")
        
        duration_seconds = len(song) / 1000.0
        print(f"Processing {duration_seconds:.2f} seconds of audio...")
        
        # --- Step 2: Calculate new frame rate ---
        # Retune from 440 Hz -> 432 Hz
        if target_freq == 432:
            print(f"Converting A=440Hz to A=432Hz...")
        else:
            print(f"Converting A=440Hz to A={target_freq}Hz...")
        
        new_rate = int(song.frame_rate * target_freq / 440.0)
        print(f"Original frame rate: {song.frame_rate}Hz")
        print(f"New frame rate: {new_rate}Hz")
        print(f"Pitch ratio: {target_freq/440.0:.4f}")
        
        # --- Step 3: Apply the new playback rate ---
        song_432 = song._spawn(song.raw_data, overrides={'frame_rate': new_rate})
        print(f"✅ Applied pitch shift using _spawn method")
        
        # --- Step 4: Normalize back to standard 44.1kHz for compatibility ---
        song_432 = song_432.set_frame_rate(44100)
        print(f"✅ Normalized to 44.1kHz for compatibility")
        
        # --- Step 5: Export the result ---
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
        print(f"Done! File saved as {output_path}")
        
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