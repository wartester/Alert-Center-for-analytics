from llm import llm

def generator_node(state):
    if state.get("deep_analysis") and not state.get("user_answers"):
        return state

    clarifications = ""
    if state.get("user_answers"):
        clarifications = "\nClarifications provided by user:\n" + "\n".join(state["user_answers"])

    # prompt = f"""
    # You are a helpful assistant generating insights from employee data based on a user query.
    # Make it short and simple upto maximum of 10 lines.
    # context: {state['context']}
    
    # user query: {state['query']}
    # {clarifications}
    # """

    prompt = f"""
    You are an expert HR analyst assistant. Based on the given employee data context and the user query, provide clear, concise, and insightful analysis to the question.

    Guidelines:
    - use the employee data provided and answer the query based on the data.
    - Focus on direct, data-backed reasons and patterns.
    - Avoid generic or vague statements.

    Employee Data:
    {state['context']}

    User Query:
    {state['query']}

    Additional Notes:
    {clarifications}
    """

    response = llm.invoke(prompt)
    print(response)
    state["response"] = response
    return state
