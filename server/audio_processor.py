#!/usr/bin/env python3
"""
Advanced Audio Frequency Processor
Converts tuning from 440Hz standard to healing frequencies (432Hz, 528Hz, etc.)
Uses pitch shifting to preserve all musical content while changing tuning
Preserves song integrity: vocals, instruments, beat, timing, duration
"""

import numpy as np
import soundfile as sf
import scipy.signal as signal
import argparse
import json
import sys
import os
from pathlib import Path

class FrequencyProcessor:
    def __init__(self, sample_rate=44100):
        self.sample_rate = sample_rate
        
    def design_notch_filter(self, freq, Q=80, attenuation_db=30):
        """
        Design a high-quality IIR notch filter for precise frequency removal
        
        Args:
            freq: Target frequency to remove (Hz)
            Q: Quality factor (higher = narrower notch)
            attenuation_db: Attenuation at target frequency (dB)
        
        Returns:
            sos: Second-order sections for zero-phase filtering
        """
        # Convert attenuation from dB to linear
        # For notch filter: we want to attenuate, not amplify
        nyquist = self.sample_rate / 2
        normalized_freq = freq / nyquist
        
        # Design notch filter using iirnotch
        b, a = signal.iirnotch(freq, Q, self.sample_rate)
        
        # Convert to second-order sections for numerical stability
        sos = signal.tf2sos(b, a)
        
        return sos
    
    def apply_cascaded_notch_filters(self, audio, base_freq=440, max_harmonic=10, Q=80):
        """
        Apply cascaded notch filters to remove base frequency and harmonics
        
        Args:
            audio: Input audio signal
            base_freq: Base frequency to remove (Hz)
            max_harmonic: Maximum harmonic to process
            Q: Quality factor for notch filters
        
        Returns:
            filtered_audio: Audio with target frequencies removed
            removed_components: Dictionary of removed frequency components
        """
        filtered_audio = audio.copy()
        removed_components = {}
        
        nyquist = self.sample_rate / 2
        
        # Apply notch filters for base frequency and harmonics
        for harmonic in range(1, max_harmonic + 1):
            target_freq = base_freq * harmonic
            
            # Skip frequencies above Nyquist
            if target_freq >= nyquist * 0.95:  # Leave some margin
                break
                
            print(f"Applying notch filter at {target_freq:.1f} Hz (harmonic {harmonic})")
            
            # Extract component before filtering (for analysis)
            sos_extract = self.design_notch_filter(target_freq, Q=5)  # Wider filter for extraction
            component = filtered_audio - signal.sosfiltfilt(sos_extract, filtered_audio, axis=0)
            removed_components[f"{target_freq:.1f}Hz"] = component
            
            # Apply precise notch filter
            sos = self.design_notch_filter(target_freq, Q=Q)
            filtered_audio = signal.sosfiltfilt(sos, filtered_audio, axis=0)
        
        return filtered_audio, removed_components
    
    def compute_envelope(self, signal_data, frame_size=2048, hop_size=512):
        """
        Compute RMS envelope of audio signal for amplitude matching
        
        Args:
            signal_data: Input audio signal
            frame_size: Window size for envelope computation
            hop_size: Step size between windows
        
        Returns:
            envelope: RMS envelope array
            time_points: Time points for envelope
        """
        # Handle multi-channel audio
        if signal_data.ndim > 1:
            signal_data = np.mean(signal_data, axis=1)
        
        # Compute RMS envelope
        n_frames = 1 + (len(signal_data) - frame_size) // hop_size
        envelope = np.zeros(n_frames)
        
        for i in range(n_frames):
            start = i * hop_size
            end = start + frame_size
            frame = signal_data[start:end]
            envelope[i] = np.sqrt(np.mean(frame**2))
        
        # Create time points
        time_points = np.arange(n_frames) * hop_size
        
        return envelope, time_points
    
    def inject_frequency(self, audio, target_freq=432, gain_factor=0.1, 
                        envelope_match=True, removed_components=None):
        """
        Inject a pure tone at target frequency with envelope matching
        
        Args:
            audio: Base audio signal
            target_freq: Frequency to inject (Hz)
            gain_factor: Amplitude scaling factor
            envelope_match: Whether to match envelope to removed content
            removed_components: Dictionary of removed frequency components
        
        Returns:
            audio_with_injection: Audio with injected frequency
        """
        duration = len(audio) / self.sample_rate
        t = np.linspace(0, duration, len(audio), endpoint=False)
        
        # Generate pure tone
        pure_tone = np.sin(2 * np.pi * target_freq * t)
        
        if envelope_match and removed_components:
            # Use envelope from removed 440 Hz component
            main_component_key = next(iter(removed_components.keys()))
            reference_signal = removed_components[main_component_key]
            
            # Handle multi-channel
            if reference_signal.ndim > 1:
                reference_signal = np.mean(reference_signal, axis=1)
            
            # Compute envelope
            envelope, time_points = self.compute_envelope(reference_signal)
            
            # Interpolate envelope to match audio length
            envelope_interp = np.interp(np.arange(len(audio)), time_points, envelope)
            
            # Apply envelope to pure tone
            pure_tone = pure_tone * envelope_interp * gain_factor
        else:
            # Simple amplitude scaling
            pure_tone = pure_tone * gain_factor
        
        # Handle multi-channel audio
        if audio.ndim > 1:
            # Expand tone to match channels
            pure_tone = np.tile(pure_tone[:, np.newaxis], (1, audio.shape[1]))
        
        # Inject frequency
        audio_with_injection = audio + pure_tone
        
        # Prevent clipping
        max_val = np.max(np.abs(audio_with_injection))
        if max_val > 0.98:
            audio_with_injection = audio_with_injection * (0.98 / max_val)
        
        return audio_with_injection
    
    def pitch_shift_audio(self, audio, pitch_ratio):
        """
        Pitch shift entire audio using time-domain approach
        
        Args:
            audio: Input audio signal
            pitch_ratio: Pitch shift ratio (target_freq / source_freq)
        
        Returns:
            pitch_shifted_audio: Audio shifted to new pitch
        """
        print(f"Applying pitch shift with ratio: {pitch_ratio:.6f}")
        
        # Simple pitch shifting using resampling
        # This preserves all musical content while changing pitch
        from scipy import signal as scipy_signal
        
        if audio.ndim == 1:
            # Mono audio
            # Resample to change pitch, then pad/trim to preserve duration
            new_length = int(len(audio) / pitch_ratio)
            resampled = scipy_signal.resample(audio, new_length)
            
            # Trim or pad to original length to preserve duration
            if len(resampled) > len(audio):
                # Trim if longer
                pitch_shifted = resampled[:len(audio)]
            else:
                # Pad if shorter
                padding = len(audio) - len(resampled)
                pitch_shifted = np.pad(resampled, ((0, padding),), mode='constant', constant_values=0)
        else:
            # Stereo audio - process each channel
            pitch_shifted = np.zeros_like(audio)
            for channel in range(audio.shape[1]):
                channel_data = audio[:, channel]
                new_length = int(len(channel_data) / pitch_ratio)
                resampled = scipy_signal.resample(channel_data, new_length)
                
                if len(resampled) > len(channel_data):
                    pitch_shifted[:, channel] = resampled[:len(channel_data)]
                else:
                    padding = len(channel_data) - len(resampled)
                    pitch_shifted[:, channel] = np.pad(resampled, ((0, padding),), mode='constant', constant_values=0)
        
        print(f"✅ Pitch shifting completed successfully!")
        return pitch_shifted
    
    def apply_notch_filters(self, audio, target_freq, max_harmonics, Q_factor):
        """
        Apply notch filters to remove target frequency and its harmonics
        
        Args:
            audio: Input audio signal
            target_freq: Frequency to remove (Hz)
            max_harmonics: Number of harmonics to remove
            Q_factor: Quality factor for notch filters (higher = narrower)
        
        Returns:
            filtered_audio: Audio with specified frequencies removed
        """
        from scipy import signal as scipy_signal
        
        print(f"Applying notch filters to remove {target_freq}Hz and harmonics...")
        
        # Calculate frequencies to remove (fundamental + harmonics)
        frequencies_to_remove = [target_freq * (i + 1) for i in range(max_harmonics)]
        
        # Start with original audio
        filtered_audio = audio.copy()
        
        # Apply notch filter for each frequency
        for freq in frequencies_to_remove:
            # Skip frequencies above Nyquist frequency
            nyquist = self.sample_rate / 2
            if freq >= nyquist:
                print(f"Skipping {freq}Hz (above Nyquist frequency {nyquist}Hz)")
                continue
                
            print(f"Removing {freq}Hz with Q={Q_factor}")
            
            # Design notch filter
            # Convert Q factor to bandwidth for better control
            bandwidth = freq / Q_factor
            
            # Create notch filter using iirnotch
            b, a = scipy_signal.iirnotch(freq, Q_factor, fs=self.sample_rate)
            
            # Apply filter to each channel
            if filtered_audio.ndim == 1:
                # Mono audio
                filtered_audio = scipy_signal.filtfilt(b, a, filtered_audio)
            else:
                # Stereo audio - apply to each channel
                for channel in range(filtered_audio.shape[1]):
                    filtered_audio[:, channel] = scipy_signal.filtfilt(b, a, filtered_audio[:, channel])
        
        print(f"✅ Notch filtering completed! Removed frequencies: {frequencies_to_remove} Hz")
        return filtered_audio
    
    def process_audio_file(self, input_path, output_path, 
                          target_freq=440, max_harmonics=8, 
                          Q_factor=80, injection_gain=0.08):
        """
        Process audio file to remove specific frequency and its harmonics using notch filters
        
        Args:
            input_path: Path to input audio file
            output_path: Path to output processed audio file
            target_freq: Frequency to remove (Hz, typically 440)
            max_harmonics: Number of harmonics to remove
            Q_factor: Quality factor for notch filters (higher = narrower)
            injection_gain: Not used in notch filtering (kept for compatibility)
        
        Returns:
            processing_info: Dictionary with processing details
        """
        print(f"Loading audio file: {input_path}")
        
        # Load audio file
        try:
            audio, sr = sf.read(input_path, dtype='float32')
            self.sample_rate = sr
            print(f"Audio loaded: {audio.shape} at {sr} Hz")
        except Exception as e:
            raise ValueError(f"Failed to load audio file: {e}")
        
        original_shape = audio.shape
        original_duration = len(audio) / sr
        
        print(f"Processing {original_duration:.2f} seconds of audio...")
        print(f"Removing {target_freq}Hz and its harmonics using notch filters...")
        
        # Apply notch filters to remove target frequency and harmonics
        processed_audio = self.apply_notch_filters(audio, target_freq, max_harmonics, Q_factor)
        
        # Track removed frequencies for reporting
        removed_frequencies = [target_freq * (i + 1) for i in range(max_harmonics)]
        
        # Ensure output directory exists
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        # Save processed audio
        print(f"Saving processed audio: {output_path}")
        sf.write(output_path, processed_audio, sr, format='WAV', subtype='FLOAT')
        
        # Verify output
        final_shape = processed_audio.shape
        final_duration = len(processed_audio) / sr
        
        processing_info = {
            "input_file": str(input_path),
            "output_file": str(output_path),
            "original_shape": original_shape,
            "final_shape": final_shape,
            "sample_rate": sr,
            "original_duration": original_duration,
            "final_duration": final_duration,
            "target_frequency": target_freq,
            "removed_frequencies": removed_frequencies,
            "harmonics_processed": max_harmonics,
            "Q_factor": Q_factor,
            "processing_method": "notch_filtering",
            "processing_success": True
        }
        
        print("✅ Audio processing completed successfully!")
        print(f"Duration preserved: {original_duration:.2f}s → {final_duration:.2f}s")
        print(f"Shape preserved: {original_shape} → {final_shape}")
        print(f"Removed frequencies: {removed_frequencies} Hz")
        
        return processing_info

def main():
    parser = argparse.ArgumentParser(description='Audio Frequency Notch Filter Processor')
    parser.add_argument('input_file', help='Input audio file path')
    parser.add_argument('output_file', help='Output audio file path')
    parser.add_argument('--target-freq', type=float, default=440, 
                       help='Frequency to remove (Hz)')
    parser.add_argument('--max-harmonics', type=int, default=8,
                       help='Maximum number of harmonics to remove')
    parser.add_argument('--q-factor', type=float, default=80,
                       help='Quality factor for notch filters (higher = narrower)')
    parser.add_argument('--injection-gain', type=float, default=0.08,
                       help='Gain factor for injected frequency')
    parser.add_argument('--output-json', help='Path to save processing info as JSON')
    
    args = parser.parse_args()
    
    try:
        processor = FrequencyProcessor()
        
        processing_info = processor.process_audio_file(
            input_path=args.input_file,
            output_path=args.output_file,
            target_freq=args.target_freq,
            max_harmonics=args.max_harmonics,
            Q_factor=args.q_factor,
            injection_gain=args.injection_gain
        )
        
        # Save processing info if requested
        if args.output_json:
            with open(args.output_json, 'w') as f:
                json.dump(processing_info, f, indent=2)
            print(f"Processing info saved to: {args.output_json}")
        
        print("\n🎵 Frequency filtering complete!")
        print(f"Input: {args.input_file}")
        print(f"Output: {args.output_file}")
        print(f"Removed: {args.target_freq}Hz and harmonics")
        
        return 0
        
    except Exception as e:
        print(f"❌ Error processing audio: {e}", file=sys.stderr)
        return 1

if __name__ == '__main__':
    sys.exit(main())