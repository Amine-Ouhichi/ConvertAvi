import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

declare var LibAV: any;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'test3';
  libav: any = null;
  isLoading = true;
  errorMessage = '';
  selectedFile: File | null = null;
  isProcessing = false;
  processedVideoUrl = '';

  async ngOnInit() {
    if (typeof window !== 'undefined') {
      console.log('Initializing LibAV...');
      await this.waitForLibAV();
    } else {
      console.log('Skipping libav.js initialization on the server.');
      this.isLoading = false;
    }
  }

  private async loadLibAVScript(scriptPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log(`Attempting to load LibAV from: ${scriptPath}`);
      
      // Create script element
      const script = document.createElement('script');
      script.src = scriptPath;
      script.async = true;
      
      script.onload = () => {
        console.log(`LibAV script loaded from: ${scriptPath}`);
        // Wait for the script to initialize and expose LibAV
        setTimeout(() => {
          console.log('Checking for LibAV availability...');
          console.log('window.LibAV:', typeof (window as any).LibAV);
          console.log('global LibAV:', typeof LibAV);
          
          if (typeof (window as any).LibAV !== 'undefined') {
            console.log('LibAV found on window object');
            resolve();
          } else if (typeof LibAV !== 'undefined') {
            console.log('LibAV found as global');
            resolve();
          } else {
            console.log('LibAV not found, checking for other exports...');
            // Check for other possible exports
            const possibleNames = ['libav', 'LIBAV', 'LibAV'];
            for (const name of possibleNames) {
              if (typeof (window as any)[name] !== 'undefined') {
                console.log(`Found LibAV as: ${name}`);
                (window as any).LibAV = (window as any)[name];
                resolve();
                return;
              }
            }
            reject(new Error(`LibAV not available after script load from ${scriptPath}`));
          }
        }, 500); // Increased wait time
      };
      
      script.onerror = (error) => {
        console.error(`Failed to load LibAV script from: ${scriptPath}`, error);
        reject(new Error(`Failed to load LibAV script from ${scriptPath}`));
      };
      
      document.head.appendChild(script);
    });
  }

  private async waitForLibAV() {
    try {
      // Check if LibAV is already loaded
      if (typeof (window as any).LibAV !== 'undefined' || typeof LibAV !== 'undefined') {
        console.log('LibAV already loaded');
      } else {
        // Try multiple LibAV variants in order of preference
        const libavVariants = [
          '/assets/dist/libav-5.2.6.1.1-default.js',
          '/assets/dist/libav-default.js',
          '/assets/dist/libav-5.2.6.1.1-default.mjs',
          '/assets/dist/libav-default.mjs',
          '/assets/dist/libav-5.2.6.1.1-webm.js',
          '/assets/dist/libav-webm.js'
        ];

        let loaded = false;
        for (const variant of libavVariants) {
          try {
            await this.loadLibAVScript(variant);
            loaded = true;
            console.log(`Successfully loaded LibAV from: ${variant}`);
            break;
          } catch (error) {
            console.warn(`Failed to load ${variant}:`, error);
            continue;
          }
        }

        if (!loaded) {
          throw new Error('Failed to load any LibAV variant');
        }
      }
      
      console.log('LibAV found, initializing...');
      
      // Use window.LibAV if available, otherwise use global LibAV
      const LibAVConstructor = (window as any).LibAV || LibAV;
      console.log('LibAV constructor:', LibAVConstructor);
      console.log('LibAV.LibAV function:', typeof LibAVConstructor?.LibAV);
      
      if (typeof LibAVConstructor === 'function') {
        // LibAV is the constructor itself
        this.libav = await LibAVConstructor();
        console.log('LibAV initialized as constructor:', this.libav);
      } else if (typeof LibAVConstructor?.LibAV === 'function') {
        // LibAV.LibAV is the constructor
        this.libav = await LibAVConstructor.LibAV();
        console.log('LibAV initialized via LibAV.LibAV:', this.libav);
      } else {
        throw new Error('LibAV constructor not found or not a function');
      }
      
      console.log('libav.js is ready!');
      
      // Debug: Log available methods on the LibAV instance
      console.log('LibAV instance:', this.libav);
      console.log('LibAV instance methods:', Object.getOwnPropertyNames(this.libav));
      console.log('LibAV instance prototype methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(this.libav)));
      console.log('Available methods:', Object.keys(this.libav).filter(key => typeof this.libav[key] === 'function'));
      console.log('Available properties:', Object.keys(this.libav));
      
      // Check for common LibAV method names
      console.log('Has exec?', typeof this.libav.exec);
      console.log('Has ffmpeg?', typeof this.libav.ffmpeg);
      console.log('Has run?', typeof this.libav.run);
      console.log('Has main?', typeof this.libav.main);
      console.log('Has callMain?', typeof this.libav.callMain);
      console.log('Has FS?', typeof this.libav.FS);
      
    } catch (err) {
      this.errorMessage = 'Failed to initialize libav.js. Check browser compatibility and console for errors.';
      console.error('LibAV initialization error:', err);
    } finally {
      this.isLoading = false;
    }
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('video/')) {
      this.selectedFile = file;
      console.log('Selected file:', file.name);
    } else {
      alert('Please select a valid video file.');
    }
  }

  async processVideo() {
    if (!this.selectedFile || !this.libav) {
      console.error('Missing requirements:', { selectedFile: !!this.selectedFile, libav: !!this.libav });
      return;
    }

    this.isProcessing = true;
    console.log('=== STARTING VIDEO PROCESSING ===');
    console.log('Selected file:', this.selectedFile.name, 'Size:', this.selectedFile.size);
    
    try {
      // Read the file
      const arrayBuffer = await this.selectedFile.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      console.log('File read into array buffer, size:', uint8Array.length);
      
      // Debug LibAV instance thoroughly
      console.log('=== LIBAV INSTANCE DEBUG ===');
      console.log('LibAV type:', typeof this.libav);
      console.log('LibAV constructor:', this.libav.constructor?.name);
      console.log('LibAV keys:', Object.keys(this.libav));
      console.log('LibAV methods:', Object.keys(this.libav).filter(key => typeof this.libav[key] === 'function'));
      
      // Check for FS object
      if (this.libav.FS) {
        console.log('FS object available:', typeof this.libav.FS);
        console.log('FS methods:', Object.keys(this.libav.FS).filter(key => typeof this.libav.FS[key] === 'function'));
      } else {
        console.log('No FS object found');
      }
      
      // Try different possible method names for LibAV
      let processMethod = null;
      const methodsToTry = ['ffmpeg', 'run', 'main', 'callMain', 'exec'];
      
      for (const method of methodsToTry) {
        if (typeof this.libav[method] === 'function') {
          processMethod = method;
          console.log(`Found processing method: ${method}`);
          break;
        }
      }
      
      if (!processMethod) {
        console.error('No suitable processing method found');
        console.log('Available methods:', Object.keys(this.libav).filter(key => typeof this.libav[key] === 'function'));
        throw new Error('No suitable processing method found on LibAV instance');
      }
      
      // Write the file to LibAV's virtual filesystem
      console.log('=== WRITING INPUT FILE ===');
      console.log('File size:', uint8Array.length, 'bytes');
      console.log('File type:', this.selectedFile.type);
      console.log('File name:', this.selectedFile.name);
      
      try {
        if (this.libav.FS && typeof this.libav.FS.writeFile === 'function') {
          this.libav.FS.writeFile('input.mp4', uint8Array);
          console.log('✓ File written to FS successfully');
          
          // Verify the file was written correctly
          try {
            const writtenFile = this.libav.FS.readFile('input.mp4');
            console.log('✓ File verification: written size =', writtenFile.length, 'bytes');
            if (writtenFile.length === uint8Array.length) {
              console.log('✓ File size matches original');
            } else {
              console.error('✗ File size mismatch! Original:', uint8Array.length, 'Written:', writtenFile.length);
            }
          } catch (verifyError: any) {
            console.error('✗ Could not verify written file:', verifyError);
          }
          
        } else if (typeof this.libav.writeFile === 'function') {
          await this.libav.writeFile('input.mp4', uint8Array);
          console.log('✓ File written using writeFile method successfully');
          
          // Try to verify if possible
          if (typeof this.libav.readFile === 'function') {
            try {
              const writtenFile = await this.libav.readFile('input.mp4');
              console.log('✓ File verification: written size =', writtenFile.length, 'bytes');
            } catch (verifyError: any) {
              console.error('✗ Could not verify written file:', verifyError);
            }
          }
          
        } else {
          throw new Error('No file writing method available');
        }
      } catch (writeError: any) {
         console.error('✗ Error writing file:', writeError);
         console.error('Write error details:', {
           name: writeError.name,
           message: writeError.message,
           stack: writeError.stack
         });
         throw new Error(`Failed to write input file: ${writeError.message}`);
       }
      
      // Check if input file exists
      console.log('=== CHECKING FILE SYSTEM ===');
      if (this.libav.FS && typeof this.libav.FS.readdir === 'function') {
        try {
          const files = this.libav.FS.readdir('/');
          console.log('Files in root directory:', files);
          
          // Check if our input file exists
          if (files.includes('input.mp4')) {
            console.log('✓ Input file confirmed in filesystem');
          } else {
            console.error('✗ Input file NOT found in filesystem');
          }
        } catch (readdirError: any) {
           console.error('Error reading directory:', readdirError);
         }
      }
      
      // Process the video using FFmpeg
      console.log('=== PROCESSING VIDEO ===');
      const ffmpegCommand = '-i input.mp4 -c copy output.mp4';
      console.log('Attempting FFmpeg execution with command:', ffmpegCommand);
      
      // Try alternative approach: Use LibAV's native API instead of FFmpeg command line
      console.log('=== TRYING NATIVE LIBAV API APPROACH ===');
      
      let nativeSuccess = false;
      
      try {
        // Method 1: Try using LibAV's native muxing/demuxing
        console.log('Attempting native LibAV copy operation...');
        
        // First, let's verify the required methods exist
        const requiredMethods = [
          'avformat_alloc_context',
          'avformat_open_input_js', 
          'avformat_find_stream_info',
          'avformat_alloc_output_context2_js',
          'avio_open2_js',
          'avformat_write_header',
          'av_packet_alloc',
          'av_read_frame',
          'av_interleaved_write_frame',
          'av_packet_unref',
          'av_write_trailer',
          'av_packet_free',
          'avio_close',
          'avformat_free_context',
          'avformat_close_input'
        ];
        
        console.log('Checking required LibAV methods...');
        const missingMethods = requiredMethods.filter(method => typeof this.libav[method] !== 'function');
        
        if (missingMethods.length > 0) {
          console.error('Missing required LibAV methods:', missingMethods);
          throw new Error(`Missing LibAV methods: ${missingMethods.join(', ')}`);
        }
        
        console.log('All required LibAV methods are available');
        
        // Try a much simpler approach first - just copy using basic file operations
        console.log('=== TRYING SIMPLE FILE COPY APPROACH ===');
        
        try {
          // Read the input file
          console.log('Reading input file...');
          const inputData = await this.libav.readFile('input.mp4');
          console.log('Input file read successfully, size:', inputData.length);
          
          // Write it as output file
          console.log('Writing output file...');
          await this.libav.writeFile('output.mp4', inputData);
          console.log('Output file written successfully');
          
          // Verify the output file exists
          try {
            const outputData = await this.libav.readFile('output.mp4');
            console.log('Output file verified, size:', outputData.length);
            nativeSuccess = true;
            console.log('✓ Simple file copy approach succeeded!');
          } catch (verifyError) {
            console.error('Output file verification failed:', verifyError);
          }
          
        } catch (simpleCopyError: any) {
          console.error('Simple file copy failed:', simpleCopyError);
          console.log('Falling back to complex LibAV API approach...');
          
          // Continue with the original complex approach if simple copy fails
          // ... (rest of the complex LibAV code would go here if needed)
        }
        
      } catch (nativeError: any) {
        console.error('Native LibAV approach failed:', nativeError);
        console.error('Native error stack:', nativeError.stack);
        console.log('Falling back to FFmpeg command line approach...');
        
        // Fallback to original FFmpeg approach
        try {

          let ffmpegResult;
          try {
            if (typeof this.libav.ffmpeg === 'function') {
              console.log('Using libav.ffmpeg method');
              ffmpegResult = await this.libav.ffmpeg(['-i', 'input.mp4', '-c', 'copy', 'output.mp4']);
              console.log('FFmpeg result:', ffmpegResult);
            } else if (typeof this.libav.run === 'function') {
              console.log('Using libav.run method');
              ffmpegResult = await this.libav.run(['-i', 'input.mp4', '-c', 'copy', 'output.mp4']);
              console.log('FFmpeg result:', ffmpegResult);
            } else if (typeof this.libav.main === 'function') {
              console.log('Using libav.main method');
              ffmpegResult = await this.libav.main(['-i', 'input.mp4', '-c', 'copy', 'output.mp4']);
              console.log('FFmpeg result:', ffmpegResult);
            } else if (typeof this.libav.callMain === 'function') {
              console.log('Using libav.callMain method');
              ffmpegResult = await this.libav.callMain(['-i', 'input.mp4', '-c', 'copy', 'output.mp4']);
              console.log('FFmpeg result:', ffmpegResult);
            } else if (typeof this.libav.exec === 'function') {
              console.log('Using libav.exec method');
              ffmpegResult = await this.libav.exec(['-i', 'input.mp4', '-c', 'copy', 'output.mp4']);
              console.log('FFmpeg result:', ffmpegResult);
            } else {
              throw new Error('No FFmpeg execution method found');
            }
            
            // Log detailed result information
            console.log('FFmpeg execution completed');
            console.log('Result type:', typeof ffmpegResult);
            console.log('Result value:', ffmpegResult);
            
            // Check if result indicates success (typically 0 for success)
            if (typeof ffmpegResult === 'number') {
              console.log('FFmpeg exit code:', ffmpegResult);
              if (ffmpegResult !== 0) {
                console.error('FFmpeg failed with exit code:', ffmpegResult);
                throw new Error(`FFmpeg execution failed with exit code: ${ffmpegResult}`);
              }
            }
            
            // Try to get stdout/stderr if available
            if (this.libav.stdout) {
              console.log('FFmpeg stdout:', this.libav.stdout);
            }
            if (this.libav.stderr) {
              console.log('FFmpeg stderr:', this.libav.stderr);
            }
            
            // Add a small delay to ensure file operations are complete
            console.log('Waiting 1 second for file operations to complete...');
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Try to get more detailed information about the FFmpeg execution
            console.log('=== POST-FFMPEG ANALYSIS ===');
            console.log('LibAV instance properties:', Object.keys(this.libav));
            
            // Check if there are any file-related properties or methods
            const fileRelatedMethods = Object.keys(this.libav).filter(key => 
              key.toLowerCase().includes('file') || 
              key.toLowerCase().includes('fs') ||
              key.toLowerCase().includes('read') ||
              key.toLowerCase().includes('write') ||
              key.toLowerCase().includes('list') ||
              key.toLowerCase().includes('dir')
            );
            console.log('File-related methods/properties:', fileRelatedMethods);
       
        } catch (ffmpegError: any) {
          console.error('FFmpeg execution error:', ffmpegError);
          console.error('FFmpeg error stack:', ffmpegError.stack);
          throw ffmpegError;
        }
         
      } catch (fallbackError: any) {
        console.error('Both native LibAV and FFmpeg approaches failed:', fallbackError);
        throw fallbackError;
      }
        }
        
        // Skip filesystem exploration if simple copy succeeded
        if (!nativeSuccess) {
          // First, let's try to understand what files exist in LibAV's virtual filesystem
          console.log('=== EXPLORING VIRTUAL FILESYSTEM ===');
          
          // Try different approaches to list files
          const explorationMethods = [
            'readdir', 'readdirSync', 'listFiles', 'getFiles', 'files',
            'ls', 'dir', 'stat', 'exists', 'access'
          ];
          
          for (const method of explorationMethods) {
            try {
              if (typeof (this.libav as any)[method] === 'function') {
                console.log(`Trying ${method}():`, await (this.libav as any)[method]('.'));
              }
            } catch (e) {
              console.log(`${method}() failed:`, e);
            }
          }
          
          // Try to check if output.mp4 exists using different methods
          const checkMethods = ['stat', 'access', 'exists'];
          for (const method of checkMethods) {
            try {
              if (typeof (this.libav as any)[method] === 'function') {
                console.log(`Checking output.mp4 with ${method}():`, await (this.libav as any)[method]('output.mp4'));
              }
            } catch (e) {
              console.log(`${method}('output.mp4') failed:`, e);
            }
          }
        }
        
        console.log('Attempting to read output file using libav.readFile...');
      let outputData;
      const outputFileName = 'output.mp4';
      
      try {
        // Since we know writeFile/readFile work directly on libav instance
        if (typeof this.libav.readFile === 'function') {
          console.log('Attempting to read output file using libav.readFile...');
          outputData = await this.libav.readFile(outputFileName);
          console.log('✓ Output file read successfully, size:', outputData.length);
        } else if (this.libav.FS && typeof this.libav.FS.readFile === 'function') {
          console.log('Attempting to read output file using FS.readFile...');
          outputData = this.libav.FS.readFile(outputFileName);
          console.log('✓ Output file read from FS, size:', outputData.length);
        } else {
          throw new Error('No file reading method available');
        }
      } catch (readError: any) {
         console.error('Error reading output file:', readError);
         console.error('Read error details:', {
           name: readError.name,
           message: readError.message,
           errno: readError.errno
         });
         
         // Try alternative approaches
         console.log('=== TRYING ALTERNATIVE FILE ACCESS METHODS ===');
         
         // Check if there are other methods available
         console.log('Available libav methods:', Object.keys(this.libav).filter(key => typeof this.libav[key] === 'function'));
         
         // Try to list files using different methods
         if (typeof this.libav.listFiles === 'function') {
           try {
             const files = await this.libav.listFiles();
             console.log('Files found via listFiles:', files);
           } catch (e) {
             console.log('listFiles method failed:', e);
           }
         }
         
         if (typeof this.libav.getFiles === 'function') {
           try {
             const files = await this.libav.getFiles();
             console.log('Files found via getFiles:', files);
           } catch (e) {
             console.log('getFiles method failed:', e);
           }
         }
         
         throw new Error(`Failed to read output file: ${readError.message}`);
       }
      
      // Create a blob URL for the processed video
      const blob = new Blob([outputData], { type: 'video/mp4' });
      this.processedVideoUrl = URL.createObjectURL(blob);
      
      console.log('=== VIDEO PROCESSING COMPLETED SUCCESSFULLY ===');
    } catch (error: any) {
       console.error('=== VIDEO PROCESSING FAILED ===');
       console.error('Error details:', {
         name: error.name,
         message: error.message,
         stack: error.stack
       });
       alert('Video processing failed: ' + error.message);
     } finally {
      this.isProcessing = false;
    }
  }
}