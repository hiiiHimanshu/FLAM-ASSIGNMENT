// Enhanced Mac Camera with OpenCV.js
// This version uses the actual OpenCV.js library for proper Canny edge detection

let cv = null;
let video = null;
let canvas = null;
let ctx = null;
let isProcessing = false;
let edgeDetectionEnabled = true;
let frameCount = 0;
let lastTime = Date.now();
let animationId = null;
let src = null;
let dst = null;
let gray = null;

// OpenCV.js loading with race condition protection
let isOpenCVLoading = false;

function loadOpenCV() {
    return new Promise((resolve, reject) => {
        if (window.cv) {
            resolve();
            return;
        }
        
        if (isOpenCVLoading) {
            // Wait for existing load to complete
            const checkInterval = setInterval(() => {
                if (window.cv) {
                    clearInterval(checkInterval);
                    resolve();
                } else if (!isOpenCVLoading) {
                    clearInterval(checkInterval);
                    reject(new Error('OpenCV loading failed'));
                }
            }, 100);
            return;
        }
        
        isOpenCVLoading = true;
        
        const script = document.createElement('script');
        script.src = 'https://docs.opencv.org/4.8.0/opencv.js';
        script.onload = () => {
            cv = window.cv;
            if (cv && cv.onRuntimeInitialized) {
                cv.onRuntimeInitialized = () => {
                    console.log('OpenCV.js loaded successfully');
                    isOpenCVLoading = false;
                    resolve();
                };
            } else {
                isOpenCVLoading = false;
                resolve();
            }
        };
        script.onerror = () => {
            isOpenCVLoading = false;
            reject(new Error('Failed to load OpenCV.js'));
        };
        document.head.appendChild(script);
    });
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', async () => {
    video = document.getElementById('video');
    canvas = document.getElementById('canvas');
    ctx = canvas.getContext('2d');
    
    // Show loading state
    document.getElementById('startBtn').textContent = 'Loading OpenCV...';
    document.getElementById('startBtn').disabled = true;
    
    try {
        await loadOpenCV();
        document.getElementById('startBtn').textContent = 'Start Camera';
        document.getElementById('startBtn').disabled = false;
        
        document.getElementById('startBtn').addEventListener('click', startCamera);
        document.getElementById('edgeToggle').addEventListener('change', (e) => {
            edgeDetectionEnabled = e.target.checked;
        });
    } catch (err) {
        showError('Failed to load OpenCV: ' + err.message);
    }
});

async function startCamera() {
    try {
        const constraints = { 
            video: { 
                width: { ideal: 1280 }, 
                height: { ideal: 720 },
                facingMode: 'user'
            } 
        };
        
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        video.srcObject = stream;
        video.onloadedmetadata = () => {
            // Validate video dimensions before proceeding
            if (!video.videoWidth || !video.videoHeight || video.videoWidth === 0 || video.videoHeight === 0) {
                showError('Invalid video dimensions. Please check your camera.');
                return;
            }
            
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            // Clean up existing matrices to prevent memory leaks
            if (src) src.delete();
            if (dst) dst.delete();
            if (gray) gray.delete();
            
            // Initialize OpenCV matrices
            if (cv) {
                try {
                    src = new cv.Mat(video.videoHeight, video.videoWidth, cv.CV_8UC4);
                    dst = new cv.Mat(video.videoHeight, video.videoWidth, cv.CV_8UC1);
                    gray = new cv.Mat(video.videoHeight, video.videoWidth, cv.CV_8UC1);
                } catch (err) {
                    showError('Failed to initialize OpenCV matrices: ' + err.message);
                    return;
                }
            }
            
            const startBtn = document.getElementById('startBtn');
            const videoContainer = document.querySelector('.video-container');
            
            if (startBtn) startBtn.style.display = 'none';
            if (videoContainer) videoContainer.style.display = 'block';
            
            startProcessing();
        };
        
    } catch (err) {
        showError('Camera access denied or not available: ' + err.message);
    }
}

function startProcessing() {
    const processFrame = () => {
        if (!video || !canvas || !ctx || !cv || video.paused || video.ended) {
            requestAnimationFrame(processFrame);
            return;
        }
        
        try {
            // Draw video frame to canvas
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // Get image data
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            
            // Only process if OpenCV matrices are initialized
            if (src && dst && gray) {
                // Convert to OpenCV Mat
                src.data.set(imageData.data);
                
                // Convert to grayscale
                cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
                
                // Apply Canny edge detection with the same thresholds as Android
                cv.Canny(gray, dst, 80, 150);
                
                // Convert back to RGBA for display
                cv.cvtColor(dst, src, cv.COLOR_GRAY2RGBA);
                
                // Update canvas
                const outputData = new ImageData(
                    new Uint8ClampedArray(src.data),
                    canvas.width,
                    canvas.height
                );
                ctx.putImageData(outputData, 0, 0);
            }
            
            frameCount++;
            const now = performance.now();
            if (now - lastTime >= 1000) {
                const fps = Math.round((frameCount * 1000) / (now - lastTime));
                const statsElement = document.getElementById('stats');
                if (statsElement) {
                    statsElement.textContent = 
                        `Resolution: ${canvas.width}x${canvas.height} | FPS: ${fps} | Edge Detection: Active`;
                }
                frameCount = 0;
                lastTime = now;
            }
            
        } catch (err) {
            console.error('Frame processing error:', err);
        }
        
        requestAnimationFrame(processFrame);
    };
    
    requestAnimationFrame(processFrame);
}

function updateStats(fps, width, height) {
    document.getElementById('stats').textContent = 
        `FPS: ${fps.toFixed(1)} | Resolution: ${width}x${height}`;
}

function showError(message) {
    const errorDiv = document.getElementById('error');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    } else {
        console.error('Error display element not found:', message);
        alert(message); // Fallback for error display
    }
}

// Cleanup when page unloads
window.addEventListener('beforeunload', () => {
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
    }
    // Clean up OpenCV matrices
    if (src) src.delete();
    if (dst) dst.delete();
    if (gray) gray.delete();
});