from typing import List, Dict


class TextChunker:

    @staticmethod
    def chunk_text(
        text: str,
        chunk_size: int = 500,
        overlap: int = 100,
        separator: str = "\n"
    ) -> List[Dict]:
        
        if not text or not text.strip():
            return []

        chunks = TextChunker._chunk_by_langchain(text, chunk_size, overlap)
        if chunks:
            return chunks

        chunks = TextChunker._chunk_by_paragraphs(text, chunk_size, overlap, separator)
        if chunks:
            return chunks

        return TextChunker._chunk_by_characters(text, chunk_size, overlap)
    
    @staticmethod
    def _chunk_by_paragraphs(
        text: str,
        chunk_size: int,
        overlap: int,
        separator: str = "\n"
    ) -> List[Dict]:
       
        # Split by separator
        paragraphs = text.split(separator)
        paragraphs = [p.strip() for p in paragraphs if p.strip()]
        
        if not paragraphs:
            return []
        
        chunks = []
        current_chunk = ""
        current_page = 1  # Assume page 1 for now (can be enhanced)
        
        for para in paragraphs:
            # If adding this paragraph exceeds chunk_size, save current chunk
            if len(current_chunk) + len(para) > chunk_size and current_chunk:
                chunks.append({
                    "content": current_chunk.strip(),
                    "page_number": current_page,
                })
                
                # Start new chunk with overlap (last part of previous chunk)
                overlap_content = current_chunk[-overlap:] if len(current_chunk) > overlap else current_chunk
                current_chunk = overlap_content + "\n" + para
            else:
                current_chunk += "\n" + para if current_chunk else para
        
        # Add last chunk
        if current_chunk.strip():
            chunks.append({
                "content": current_chunk.strip(),
                "page_number": current_page,
            })
        
        return chunks
    
    @staticmethod
    def _chunk_by_characters(
        text: str,
        chunk_size: int,
        overlap: int
    ) -> List[Dict]:
        
        chunks = []
        start = 0
        current_page = 1
        
        while start < len(text):
            end = min(start + chunk_size, len(text))
            
            # Try to break at word boundary
            if end < len(text):
                last_space = text.rfind(' ', start, end)
                if last_space > start:
                    end = last_space
            
            chunk_content = text[start:end].strip()
            if chunk_content:
                chunks.append({
                    "content": chunk_content,
                    "page_number": current_page,
                })
            
            # Move to next chunk with overlap
            start = end - overlap if end < len(text) else end
        
        return chunks
    
    @staticmethod
    def chunk_text_by_page(
        pages_dict: Dict[int, str],
        chunk_size: int = 500,
        overlap: int = 100
    ) -> List[Dict]:
        
        all_chunks = []
        
        for page_num, page_text in sorted(pages_dict.items()):
            page_chunks = TextChunker._chunk_by_langchain(page_text, chunk_size, overlap)
            if not page_chunks:
                page_chunks = TextChunker._chunk_by_characters(page_text, chunk_size, overlap)
            
            for chunk in page_chunks:
                chunk['page_number'] = page_num
                all_chunks.append(chunk)
        
        return all_chunks

    @staticmethod
    def _chunk_by_langchain(text: str, chunk_size: int, overlap: int) -> List[Dict]:
        try:
            from langchain.text_splitter import RecursiveCharacterTextSplitter
        except Exception:
            return []

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=overlap,
            separators=["\n\n", "\n", " ", ""],
            length_function=len,
        )
        split_texts = splitter.split_text(text)
        return [{"content": chunk.strip(), "page_number": 1} for chunk in split_texts if chunk.strip()]
