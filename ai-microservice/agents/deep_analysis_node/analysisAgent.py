from llm import llm
import json

def analysisAgent(state):
    query = state['query']
    dataset_info = state['dataset_info']
    employees_info = state['employees_info']
    questions = state['questions']

    prompt_template = """
    You are a skilled data analyst.
    Your task is to analyze the following dataset deeply based on the users question. You should provide actionable, well-reasoned, and clear insights backed by the data.
    Validate the analysis you made with the data accurately.
    Output must be clear, and well-structured. Include trends, anomalies, and potential reasons where relevant.

    Inputs:
    - goal: {question}
    - dataset_info: {dataset_info}
    - employees_info: {employees_info}

    Output:
    - summary: A summary of what this analysis.
    - keyfindings: Key findings (in bullet points or paragraphs).
    - patterns: List of bullet points
    - correlations: List of bullet points
    - outliers: List of bullet points
    - implications : List of bullet points
    - recommendations: List of bullet points
    - output in json

    Do not make up data. Base your analysis only on the snapshot and inferred schema.
    """
    analysis_responses = []
    for question in questions:
        prompt = prompt_template.format(
            question = question,
            dataset_info = dataset_info,
            employees_info = employees_info
        )
        try:
            response = llm.invoke(prompt)
            response = response.content
            json_string = response.strip()
            json_string = json_string.lstrip('```json').rstrip('```')
            parsed_response = json.loads(json_string)
        except Exception as e:
            print(e)

        # print(f"Question: {question}:")
        # print(parsed_response)
        analysis_responses.append(parsed_response)
        # print('='*100)
    
    print("analysis completed")

    return {"analysis_responses" : analysis_responses}