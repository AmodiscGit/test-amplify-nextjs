/**
 * PDF Text Extraction Service
 * Extracts text content from PDF files for AI analysis
 */

export const extractTextFromPDF = async (file) => {
    if (!file || file.type !== 'application/pdf') {
        throw new Error('Invalid file: Please provide a PDF file');
    }

    try {
        // Dynamically import pdfjs-dist to keep bundle size manageable
        const pdfjs = await import('pdfjs-dist');
        
        // Set up worker for PDF processing
        pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

        const fileBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument(fileBuffer).promise;

        let fullText = '';

        // Extract text from each page
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            
            // Extract text items and join them
            const pageText = textContent.items
                .map((item) => item.str)
                .join(' ');
            
            fullText += pageText + '\n\n';
        }

        // Clean up whitespace
        fullText = fullText.trim();

        if (!fullText || fullText.length < 10) {
            throw new Error('PDF appears to be empty or contains no extractable text');
        }

        return {
            text: fullText,
            source: 'pdf',
            filename: file.name,
            pageCount: pdf.numPages,
        };
    } catch (error) {
        if (error.message.includes('PDF')) {
            throw error;
        }
        throw new Error(`Failed to extract text from PDF: ${error.message}`);
    }
};

/**
 * Validates if file is supported for extraction
 */
export const isSupportedFile = (file) => {
    if (!file) return false;
    
    const isPDF = file.type === 'application/pdf';
    const isAudio = file.type?.includes('audio');
    const isVideo = file.type?.includes('video');
    
    return isPDF || isAudio || isVideo;
};

/**
 * Determines the type of file and returns the appropriate source
 */
export const getFileSource = (file) => {
    if (!file) return null;
    
    if (file.type === 'application/pdf') {
        return 'pdf';
    }
    if (file.type?.includes('video')) {
        return 'video';
    }
    if (file.type?.includes('audio')) {
        return 'audio';
    }
    
    return null;
};
