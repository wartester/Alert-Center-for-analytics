from llm import llm
import json
def deepQuestionsAgent(state):
    query = state['query']
    dataset_info = state['dataset_info']
    employees_info = state['employees_info']
    prompt = f"""
    You are a data analysis assistant.

    Your role is to take a user’s high-level analytical goal and generate a set of deep, targeted questions.
    These questions should guide an analyst toward a more thorough understanding of the goal by encouraging exploration, segmentation, and causal reasoning.

    Instructions:
    - Generate up to 5 insightful, data-relevant questions.
    - Use the dataset structure to tailor your questions (e.g., look at the available columns, data types, and what kind of information they can reveal).
    - The questions should help the user decompose their analytic goal and explore it from multiple angles (e.g., trends, employee segments, projects, performance , feedback, reasons for leaving).
    - Each question should be specific enough to guide actionable analysis or investigation.
    - Use a clear and concise style, but maintain depth.

    Inputs:
    - goal: {query}
    - dataset_info: {dataset_info}
    - employee_info : {employees_info}

    
    Output:
    - deep_questions: A list of up to 5 specific, data-driven questions that support the analytic goal
    - provide the output in json

    Example :

    Analytical goal:
    Why are the employees leaving the company

    Dataset Info:
    - Employee Id (string)
    - Total Experience (number)
    - Latest Overall Rating On Performance (number)
    - Last 3 Overall Rating On Performace (number)
    - Separation Reason - Employee (string)
    - Employee Feedback Score (number)
    - Exit Feedback Summary (string)
    - Work-Life Balance Score (number)

    Decomposed question:
    1. How has the employee exit rate changed month-over-month, and during which periods was the increase most pronounced?
    2. Are specific departments, roles, or business units showing a higher employee exit rate relative to others?
    3. Are specific departments, roles, or business units showing a higher employee exit rate relative to others?
    4. Do exited employees exhibit different patterns in recent engagement metrics (e.g., project involvement, training hours last year) or tenure in their current role compared to active employees?
    5. What are the most common separation reasons among exited employees, and what is the tenure distribution (time from Date Of Joining to Date Of Exit) among them? Are recent hires more likely to exit early?
    """

    response = llm.invoke(prompt)
    print('='*100)
    print(response)
    print("="*100)
    response = response.content
    json_string = response.strip()
    json_string = json_string.lstrip('```json').rstrip('```')
    parsed_questions = json.loads(json_string)
    state['questions'] = parsed_questions['deep_questions']
    return state



