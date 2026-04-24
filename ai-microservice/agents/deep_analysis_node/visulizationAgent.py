from llm import llm
import json

def visulizationAgent(state):
    query = state['query']
    dataset_info = state['dataset_info']
    employees_info = state['employees_info']
    questions = state['questions']
    analysis_responses = state['analysis_responses']
    prompt_template = """
    You are a skilled data visualization expert.

    Your task is to generate a chart configuration **based on a given insight or analysis** derived from employee or HR data.

    ---
    question: {question}
    Here is the analysis to visualize: {analysis_response}
    employees_info: {employees_info}
    ---

    Instructions:
    1. Determine the most appropriate chart type based on the content (e.g., bar, pie, line, scatter).
    2. Identify the best variables for the X and Y axes.
    3. If the analysis involves groupings, trends, or comparisons, **aggregate the data points accordingly**.
    4. Output a valid JSON object in the following structure:

    Ouput:
    - chart_type: "<bar|line|pie|scatter|area|...>",
    - title: "<Chart Title>",
    - x_label: "<X-Axis Label>",
    - y_label: "<Y-Axis Label>",
    - data: [
        {{ "{{" }} "<x_label>": <value>, "<y_label>": <value> {{ "}}" }},
        ...
        ]

    Notes:
    - Ensure axis labels match the keys in the data array.
    - If it's a pie chart, use only two keys: "label" and "value".
    - Generate only bar, multibar and line graph.
    - Do not include explanation or commentary — output only the JSON.

    Make sure the data points reflect the summary and numerical values mentioned in the analysis. Do not fabricate values — use those inferred or mentioned in the analysis text.

    """
    visulization_responses = []
    for question, analysis_response in zip(questions, analysis_responses):
        prompt = prompt_template.format(
            question = question,
            analysis_response = analysis_response,
            employees_info = employees_info
        )

        response = llm.invoke(prompt)

        response = response.content
        json_string = response.strip()
        json_string = json_string.lstrip('```json').rstrip('```')
        visulization_response = json.loads(json_string)

        visulization_responses.append(visulization_response)

    return {'visulization_responses' : visulization_responses}



    