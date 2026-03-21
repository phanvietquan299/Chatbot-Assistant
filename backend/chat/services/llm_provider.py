class LLMProvider:
    @staticmethod
    def generate_response(history, message):
        return {"content": "This is a fake response for " + message}