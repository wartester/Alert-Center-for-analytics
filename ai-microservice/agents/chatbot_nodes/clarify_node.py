from llm import llm

def clarify_node(state):
    if state.get("deep_analysis") and not state.get("user_answers"):
        prompt = f"""
        You are an assistant helping a user conduct a deep analysis on employee data.

        Based on the context below and the user's query, conduct deep analytics on the data for example ask yourself some questions
        why are you considering them and if you have any doubts then ask 4 questions like on what the deep analytics should be focused on.

        context: {state['context']}
        
        user query: {state['query']}
        """

        response = llm.invoke(prompt)
        questions = response.content.strip().split("\n")
        
        questions = [q.strip("0123456789. ").strip() for q in questions if q.strip()]

        state["clarification_questions"] = questions[:5]
        state["response"] = {"content": "\n".join([f"{i+1}. {q}" for i, q in enumerate(questions[:5])])}
    return state
