import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import { storage } from './storage';
import type { AudioFile } from '@shared/schema';

export interface AudioProcessingResult {
  success: boolean;
  outputPath?: string;
  error?: string;
  duration?: number;
  processingInfo?: any;
}

export interface ProcessingJob {
  audioFileId: string;
  inputPath: string;
  outputPath: string;
  removeFrequency: number;
  injectFrequency?: number;
  maxHarmonics: number;
  qFactor: number;
  injectionGain: number;
}

export class AudioProcessor {
  private static readonly TEMP_DIR = '/tmp/audio_processing';
  private static readonly PYTHON_SCRIPT = path.join(process.cwd(), 'server', 'audio_processor.py');

  /**
   * Initialize processing environment
   */
  static async initializeEnvironment() {
    try {
      await fs.mkdir(this.TEMP_DIR, { recursive: true });
      console.log('Audio processing environment initialized');
    } catch (error) {
      console.error('Failed to initialize audio processing environment:', error);
      throw error;
    }
  }

  /**
   * Process audio file using Python script with advanced IIR filtering
   */
  static async processFrequencyFilter(
    inputPath: string,
    outputPath: string,
    targetFrequency: number = 440,
    maxHarmonics: number = 3,
    qFactor: number = 80,
    injectionGain: number = 0.08
  ): Promise<AudioProcessingResult> {
    try {
      console.log(`Starting audio processing:
        Input: ${inputPath}
        Output: ${outputPath}
        Removing: ${targetFrequency} Hz and harmonics
        Max Harmonics: ${maxHarmonics}
        Q-Factor: ${qFactor}`);

      // Ensure output directory exists
      await fs.mkdir(path.dirname(outputPath), { recursive: true });

      // Prepare Python script arguments
      const args = [
        this.PYTHON_SCRIPT,
        inputPath,
        outputPath,
        '--target-freq', targetFrequency.toString(),
        '--max-harmonics', maxHarmonics.toString(),
        '--q-factor', qFactor.toString(),
        '--injection-gain', injectionGain.toString()
      ];

      // Add JSON output for processing metadata
      const jsonOutputPath = outputPath.replace(/\.[^.]+$/, '_info.json');
      args.push('--output-json', jsonOutputPath);

      console.log('Python command:', 'python3', args.join(' '));

      // Execute Python audio processor
      const result = await this.executePythonScript(args);

      if (!result.success) {
        throw new Error(result.error || 'Python script failed');
      }

      // Read processing metadata
      let processingInfo;
      try {
        const jsonData = await fs.readFile(jsonOutputPath, 'utf-8');
        processingInfo = JSON.parse(jsonData);
        console.log('Processing completed with info:', {
          duration: processingInfo.final_duration,
          harmonics: Object.keys(processingInfo.removed_components || {}).length,
          injected: processingInfo.injected_frequency
        });
      } catch (error) {
        console.warn('Could not read processing info JSON:', error);
      }

      // Verify output file exists
      try {
        const stats = await fs.stat(outputPath);
        console.log(`✅ Processed audio file created: ${outputPath} (${stats.size} bytes)`);
      } catch (error) {
        throw new Error(`Output file not created: ${outputPath}`);
      }

      return {
        success: true,
        outputPath,
        duration: processingInfo?.final_duration,
        processingInfo
      };

    } catch (error) {
      console.error('Audio processing failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown processing error'
      };
    }
  }

  /**
   * Execute Python script with proper error handling
   */
  private static async executePythonScript(args: string[]): Promise<{ success: boolean; error?: string; output?: string }> {
    return new Promise((resolve) => {
      const python = spawn('python3', args, {
        cwd: process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, PYTHONPATH: process.cwd() }
      });

      let stdout = '';
      let stderr = '';

      python.stdout.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        console.log('[Python]', output.trim());
      });

      python.stderr.on('data', (data) => {
        const error = data.toString();
        stderr += error;
        console.error('[Python Error]', error.trim());
      });

      python.on('close', (code) => {
        if (code === 0) {
          resolve({ success: true, output: stdout });
        } else {
          resolve({ 
            success: false, 
            error: `Python script exited with code ${code}. stderr: ${stderr}` 
          });
        }
      });

      python.on('error', (error) => {
        resolve({ 
          success: false, 
          error: `Failed to spawn Python process: ${error.message}` 
        });
      });
    });
  }

  /**
   * Start processing job for an audio file
   */
  static async startProcessingJob(audioFileId: string): Promise<boolean> {
    try {
      console.log(`Starting processing job for audio file: ${audioFileId}`);

      // Get audio file record
      const audioFile = await storage.getAudioFile(audioFileId);
      if (!audioFile) {
        throw new Error('Audio file not found');
      }

      // Mark processing as started
      await storage.updateAudioFile(audioFileId, {
        status: 'processing',
        processingStartedAt: new Date(),
        processingError: null
      });

      // Determine input and output paths
      const inputPath = path.join(this.TEMP_DIR, `input_${audioFileId}.wav`);
      const outputPath = path.join(this.TEMP_DIR, `output_${audioFileId}.wav`);

      // Download original file from object storage
      console.log(`📥 Downloading audio file from object storage...`);
      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorage = new ObjectStorageService();
      
      try {
        // Handle both URL formats: full Google Cloud Storage URLs and /objects/ paths
        let file;
        if (audioFile.objectPath.startsWith('https://storage.googleapis.com/')) {
          // Handle full Google Cloud Storage URL
          file = await objectStorage.getFileFromStorageUrl(audioFile.objectPath);
        } else {
          // Handle /objects/ path format
          file = await objectStorage.getObjectEntityFile(audioFile.objectPath);
        }
        
        await objectStorage.downloadObjectToFile(file, inputPath);
        console.log(`✅ Audio file downloaded to: ${inputPath}`);
      } catch (downloadError) {
        throw new Error(`Failed to download audio file: ${downloadError instanceof Error ? downloadError.message : 'Unknown download error'}`);
      }
      
      // Extract processing parameters
      const params = audioFile.processingParams as any || {};
      const removeFrequency = audioFile.originalFrequency || 440;
      // DISABLED: Frequency injection creates pure tones (beeping sounds) instead of music
      // TODO: Implement proper pitch-shifting of removed components for better results
      const injectFrequency = undefined; // Disable injection to prevent beeping sounds
      const maxHarmonics = params.maxHarmonics || 2; // Only remove 440Hz and 880Hz
      const qFactor = params.qFactor || 15; // Very gentle filtering to preserve music
      const injectionGain = params.injectionGain || 0.01; // Minimal gain to avoid artifacts

      // Process the audio using notch filters to remove 440Hz
      const result = await this.processFrequencyFilter(
        inputPath,
        outputPath,
        440, // Always remove 440Hz frequency and its harmonics
        maxHarmonics,
        qFactor,
        injectionGain
      );

      if (result.success && result.outputPath) {
        // Upload processed file to object storage
        console.log(`📤 Uploading processed file to object storage...`);
        const objectStorage = new ObjectStorageService();
        
        // Get the private object directory and create unique path for processed file
        const privateDir = objectStorage.getPrivateObjectDir();
        const processedObjectPath = `${privateDir}/processed/${audioFileId}.wav`;
        
        // Upload the processed file
        const uploadedPath = await objectStorage.uploadFile(result.outputPath, processedObjectPath);
        console.log(`✅ Processed file uploaded to: ${uploadedPath}`);
        
        // Update database with success
        await storage.updateAudioFile(audioFileId, {
          status: 'completed',
          processedAt: new Date(),
          processedObjectPath: uploadedPath,
          duration: result.duration ? Math.round(result.duration) : undefined, // Round to integer seconds
          processingParams: {
            ...params,
            processingInfo: result.processingInfo
          }
        });

        console.log(`✅ Processing completed for audio file: ${audioFileId}`);
        return true;
      } else {
        // Update database with failure
        await storage.updateAudioFile(audioFileId, {
          status: 'failed',
          processedAt: new Date(),
          processingError: result.error || 'Unknown processing error'
        });

        console.error(`❌ Processing failed for audio file: ${audioFileId} - ${result.error}`);
        return false;
      }

    } catch (error) {
      console.error(`Processing job failed for ${audioFileId}:`, error);
      
      // Update database with failure
      try {
        await storage.updateAudioFile(audioFileId, {
          status: 'failed',
          processedAt: new Date(),
          processingError: error instanceof Error ? error.message : 'Unknown error'
        });
      } catch (dbError) {
        console.error('Failed to update database after processing error:', dbError);
      }

      return false;
    }
  }

  /**
   * Get processing status for an audio file
   */
  static async getProcessingStatus(audioFileId: string): Promise<{
    status: string;
    progress?: number;
    error?: string;
    processedAt?: Date;
  } | null> {
    try {
      const audioFile = await storage.getAudioFile(audioFileId);
      if (!audioFile) {
        return null;
      }

      return {
        status: audioFile.status || 'pending',
        error: audioFile.processingError || undefined,
        processedAt: audioFile.processedAt || undefined
      };
    } catch (error) {
      console.error('Failed to get processing status:', error);
      return null;
    }
  }

  /**
   * Validate audio file format and size
   */
  static async validateAudioFile(buffer: ArrayBuffer, filename: string): Promise<boolean> {
    // Check file size (max 50MB)
    if (buffer.byteLength > 50 * 1024 * 1024) {
      return false;
    }

    // Check file extension
    const validExtensions = ['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg'];
    const extension = filename.toLowerCase().substring(filename.lastIndexOf('.'));
    return validExtensions.includes(extension);
  }

  /**
   * Get frequency information and healing properties
   */
  static getFrequencyInfo(frequency: number) {
    const frequencyMap: Record<number, { name: string; description: string; color: string; category: string }> = {
      440: { name: "Standard A440", description: "Conventional tuning standard", color: "red", category: "Standard" },
      432: { name: "Natural Harmony", description: "Earth's resonance frequency", color: "amber", category: "Natural" },
      444: { name: "Angelic Resonance", description: "Bright and luminous frequency", color: "slate", category: "Angelic" },
      
      // Solfeggio Frequencies
      396: { name: "Liberation", description: "Releases fear & guilt", color: "red", category: "Solfeggio" },
      417: { name: "Change", description: "Transmutation & new beginnings", color: "orange", category: "Solfeggio" },
      528: { name: "Love & DNA Repair", description: "Miracle frequency for transformation", color: "green", category: "Solfeggio" },
      639: { name: "Harmony", description: "Relationship harmony & communication", color: "blue", category: "Solfeggio" },
      741: { name: "Expression", description: "Intuition & truth", color: "indigo", category: "Solfeggio" },
      852: { name: "Intuition", description: "Spiritual order & awareness", color: "purple", category: "Solfeggio" },
      963: { name: "Divine Connection", description: "Unity & crown chakra activation", color: "violet", category: "Solfeggio" },
    };

    return frequencyMap[frequency] || { 
      name: "Custom Frequency", 
      description: `Custom frequency at ${frequency} Hz`, 
      color: "gray",
      category: "Custom"
    };
  }

  /**
   * Get subscription limits for audio processing
   */
  static getSubscriptionLimits(tier: string): {
    maxFileSize: number;
    maxFiles: number;
    allowedFrequencies: number[];
    maxHarmonics: number;
  } {
    const limits = {
      free: {
        maxFileSize: 5 * 1024 * 1024, // 5MB
        maxFiles: 0, // No processing for free tier
        allowedFrequencies: [],
        maxHarmonics: 0
      },
      basic: {
        maxFileSize: 25 * 1024 * 1024, // 25MB
        maxFiles: 5, // 5 files per month
        allowedFrequencies: [432, 444],
        maxHarmonics: 6
      },
      pro: {
        maxFileSize: 50 * 1024 * 1024, // 50MB
        maxFiles: 50, // 50 files per month
        allowedFrequencies: [432, 444, 396, 417, 528, 639, 741, 852, 963],
        maxHarmonics: 8
      },
      studio: {
        maxFileSize: 100 * 1024 * 1024, // 100MB
        maxFiles: -1, // Unlimited
        allowedFrequencies: [432, 444, 396, 417, 528, 639, 741, 852, 963], // + custom
        maxHarmonics: 12
      }
    };

    return limits[tier as keyof typeof limits] || limits.free;
  }
}

// Initialize environment on startup
AudioProcessor.initializeEnvironment().catch(console.error);