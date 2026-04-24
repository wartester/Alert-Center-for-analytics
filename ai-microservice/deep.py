from graphs import deepGraph
from utils import renderQuestion
import sys

def runDeep(taskId,  query):
    initial_state = {
        "query": query,
        "taskId":taskId,
        "dataset_info": """
            Dataset Info:
            - Employee Id (string)
            - Total Experience (number)
            - Latest Overall Rating On Performance (number)
            - Last 3 Overall Rating On Performace (number)
            - Separation Reason - Employee (string)
            - Employee Feedback Score (number)
            - Exit Feedback Summary (string)
            - Work-Life Balance Score (number)
        """,
    }


    result = deepGraph.invoke(initial_state)

    questions = result['questions']

    analysis_responses = result['analysis_responses']

    visulization_responses = result['visulization_responses']

    html_report = "<html><head><script src='https://cdn.plot.ly/plotly-latest.min.js'></script></head><body>"
    html_report += f"""<header style="margin-bottom: 50px; padding-bottom: 20px; border-bottom: 2px solid #ccc;">
            <h1 style="font-size: 28px; color: #2c3e50;">Original Query</h1>
            <p style="font-size: 20px; color: #555; font-style: italic; margin-top: 10px;">
                {query}
            </p>
        </header>"""
    i = 1

    for question, analysis_response, visulization_response in zip(questions, analysis_responses, visulization_responses):
        print(f"Question {i}")
        print(question)
        print('='*100)
        print(analysis_response)
        print('='*100)
        print(visulization_response)
        print('='*100)


        

        html_report += renderQuestion(
            question_number = i,
            question=question,
            analysis=analysis_response,
            chart_info=visulization_response
        )

        i+=1

    html_report += "</body></html>"

    with open("report.html", "w") as f:
        f.write(html_report)


if __name__ == '__main__':
    with open("hello.txt", 'a') as f:
            f.write("hello in chat\n")
    if len(sys.argv) < 2 :
        print("Usage: chat.py <user_id> <task_id> <query> <deep_analysis> <questions> <user_answers>")
        with open('output.txt', 'w') as printFile:
            printFile.write("Usage: chat.py <user_id> <task_id> <query> <deep_analysis> <questions> <user_answers>")  
        # sys.exit(1)
    try:
        taskId = sys.argv[1]
        query = sys.argv[2]
        print(taskId)
        print(query)
        runDeep(taskId, query)
    except Exception as e:
        with open("hello.txt", 'a') as f:
            f.write(f"error {e}\n")
