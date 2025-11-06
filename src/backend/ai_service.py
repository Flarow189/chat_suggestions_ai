import os
import openai
from typing import Optional, List
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class AIService:
    def __init__(self):
        # Initialize OpenAI client
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            logger.warning("OPENAI_API_KEY not found. Using fallback responses.")
            self.client = None
        else:
            self.client = openai.OpenAI(api_key=api_key)
    
    def _get_tone_prompt(self, tone: str) -> str:
        """Get tone-specific prompt instructions."""
        tone_instructions = {
            "friendly": "Respond in a warm, approachable, and positive tone. Be encouraging and supportive.",
            "assertive": "Respond with confidence and directness. Be clear and firm in your communication.",
            "apologetic": "Respond with genuine remorse and understanding. Acknowledge any mistakes or issues.",
            "supportive": "Respond with empathy and encouragement. Offer help and show you care about the person."
        }
        return tone_instructions.get(tone.lower(), "Respond naturally and appropriately.")
    
    async def generate_suggestion(self, message: str, tone: str, context: Optional[List[str]] = None) -> str:
        """
        Generate AI-powered chat suggestion.
        
        Args:
            message: The incoming message to respond to
            tone: Desired tone (friendly, assertive, apologetic, supportive)
            context: Optional list of previous messages for context
            
        Returns:
            Generated suggestion string
        """
        try:
            if not self.client:
                # Fallback response if OpenAI is not configured
                return self._get_fallback_response(message, tone)
            
            # Build context for the AI
            context_text = ""
            if context and len(context) > 0:
                context_text = f"\nPrevious messages:\n" + "\n".join(context[-3:]) + "\n"
            
            # Create the prompt
            tone_instruction = self._get_tone_prompt(tone)
            prompt = f"""You are a helpful AI assistant that suggests responses to chat messages.

{tone_instruction}

Current message: "{message}"
{context_text}

Please suggest a natural, appropriate response that matches the requested tone. Keep it concise and conversational.

Suggestion:"""
            
            # Call OpenAI API
            response = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful AI assistant that suggests chat responses."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=150,
                temperature=0.7
            )
            
            suggestion = response.choices[0].message.content.strip()
            logger.info(f"Generated suggestion for tone '{tone}': {suggestion[:50]}...")
            
            return suggestion
            
        except Exception as e:
            logger.error(f"Error generating suggestion: {str(e)}")
            return self._get_fallback_response(message, tone)
    
    def _get_fallback_response(self, message: str, tone: str) -> str:
        """Provide fallback responses when AI service is unavailable."""
        fallbacks = {
            "friendly": [
                "That sounds great! 😊",
                "Thanks for sharing that with me!",
                "I appreciate you telling me about this.",
                "That's really interesting!"
            ],
            "assertive": [
                "I understand your point.",
                "Let's address this directly.",
                "I need to be clear about this.",
                "Here's what we should do."
            ],
            "apologetic": [
                "I'm sorry about that.",
                "I apologize for the inconvenience.",
                "I understand your frustration.",
                "Let me make this right."
            ],
            "supportive": [
                "I'm here for you.",
                "You're doing great!",
                "I believe in you.",
                "You've got this!"
            ]
        }
        
        import random
        responses = fallbacks.get(tone.lower(), fallbacks["friendly"])
        return random.choice(responses) 