/**
 * Word Document Text Extraction Service
 * Extracts text content from DOCX files for AI analysis
 */

export const extractTextFromDocx = async (file) => {
    if (!file || file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        throw new Error('Invalid file: Please provide a Word (.docx) file');
    }

    try {
        // Dynamically import mammoth to keep bundle size manageable
        const mammoth = await import('mammoth');

        const arrayBuffer = await file.arrayBuffer();
        
        // Extract text content from the Word document
        const result = await mammoth.extractRawText({ arrayBuffer });
        
        let fullText = result.value;

        // Clean up whitespace
        fullText = fullText.trim();

        if (!fullText || fullText.length < 10) {
            throw new Error('Document appears to be empty or contains no extractable text');
        }

        return {
            text: fullText,
            source: 'docx',
            filename: file.name,
        };
    } catch (error) {
        if (error.message.includes('Word') || error.message.includes('DOCX')) {
            throw error;
        }
        throw new Error(`Failed to extract text from Word document: ${error.message}`);
    }
};

/**
 * Validates if file is supported for extraction
 */
export const isSupportedFileWithDocx = (file) => {
    if (!file) return false;
    
    const isPDF = file.type === 'application/pdf';
    const isDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const isAudio = file.type?.includes('audio');
    const isVideo = file.type?.includes('video');
    
    return isPDF || isDocx || isAudio || isVideo;
};

/**
 * Determines the type of file and returns the appropriate source
 */
export const getFileSourceWithDocx = (file) => {
    if (!file) return null;
    
    if (file.type === 'application/pdf') {
        return 'pdf';
    }
    if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        return 'docx';
    }
    if (file.type?.includes('video')) {
        return 'video';
    }
    if (file.type?.includes('audio')) {
        return 'audio';
    }
    
    return null;
};
