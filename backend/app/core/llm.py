import os
from typing import List, Dict, Optional
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()


class DoubaoClient:
    """Wrapper for LLM API using OpenAI-compatible interface"""
    
    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        model_name: Optional[str] = None
    ):
        self.base_url = base_url or os.getenv("ARK_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
        self.api_key = api_key or os.getenv("ARK_API_KEY")
        self.model_name = model_name or os.getenv("ARK_MODEL_NAME", "doubao-seed-1-6-251015")
        self.reasoning_effort = os.getenv("ARK_REASONING_EFFORT", "medium")
        
        if not self.api_key:
            raise ValueError("API key not found - please configure in Settings or set ARK_API_KEY environment variable")
        
        self.client = OpenAI(
            base_url=self.base_url,
            api_key=self.api_key,
        )
    
    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        stream: bool = False,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None
    ):
        """
        Send a chat completion request to LLM API
        
        Args:
            messages: List of message dicts with 'role' and 'content'
            stream: Whether to stream the response
            temperature: Sampling temperature
            max_tokens: Maximum tokens to generate
        
        Returns:
            Completion response or stream
        """
        params = {
            "model": self.model_name,
            "messages": messages,
            "stream": stream,
            "temperature": temperature,
        }
        
        # Only add reasoning_effort for Doubao models
        if "doubao" in self.model_name.lower() or "ark" in self.base_url.lower():
            params["reasoning_effort"] = self.reasoning_effort
        
        if max_tokens:
            params["max_tokens"] = max_tokens
        
        return self.client.chat.completions.create(**params)
    
    def chat_completion_sync(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        include_reasoning: bool = False
    ) -> str:
        """
        Synchronous chat completion that returns just the content
        
        Args:
            messages: Chat messages
            temperature: Sampling temperature
            max_tokens: Maximum tokens to generate
            include_reasoning: If True, prepend reasoning content (default: False)
        
        Returns:
            The assistant's response content as string
        """
        completion = self.chat_completion(
            messages=messages,
            stream=False,
            temperature=temperature,
            max_tokens=max_tokens
        )
        
        message = completion.choices[0].message
        response_parts = []
        
        # Only include reasoning if explicitly requested
        if include_reasoning and hasattr(message, 'reasoning_content') and message.reasoning_content:
            response_parts.append(f"[Reasoning]: {message.reasoning_content}")
        
        if message.content:
            response_parts.append(message.content)
        
        return "\n".join(response_parts) if response_parts else ""
    
    def chat_completion_stream(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: Optional[int] = None
    ):
        """
        Streaming chat completion
        
        Yields:
            Content chunks as they arrive
        """
        stream = self.chat_completion(
            messages=messages,
            stream=True,
            temperature=temperature,
            max_tokens=max_tokens
        )
        
        with stream:
            for chunk in stream:
                delta = chunk.choices[0].delta
                
                # Yield reasoning content if present
                if hasattr(delta, 'reasoning_content') and delta.reasoning_content:
                    yield f"[Reasoning]: {delta.reasoning_content}"
                
                # Yield main content
                if delta.content:
                    yield delta.content


def create_llm_client(
    base_url: Optional[str] = None,
    api_key: Optional[str] = None,
    model_name: Optional[str] = None
) -> DoubaoClient:
    """Factory function to create LLM client with custom settings"""
    return DoubaoClient(
        base_url=base_url,
        api_key=api_key,
        model_name=model_name
    )
