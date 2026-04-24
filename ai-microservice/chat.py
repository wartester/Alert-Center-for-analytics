from graphs import chatGraph
from db import insights_collection
from langchain_core.messages import AIMessage
import sys

def run_chatbot(user_id, task_id, query, deep_analysis,questions, user_answers):
    initial_state = {
        "user_id": user_id,
        "task_id": task_id,
        "query": query,
        "deep_analysis": deep_analysis,
        "clarification_questions": questions,
        "user_answers": user_answers
    }

    result = chatGraph.invoke(initial_state)

    print(f"result: {result['response']}")
    if isinstance(result['response'], AIMessage):
        with open('hello.txt', 'a') as f:
            f.write("\ninside no questions\n")
        with open('output.txt', 'w') as output:
            output.write(result['response'].content)

    else:
        with open('output.txt', 'w') as output:
            output.write(result['response']['content'])

if __name__ == '__main__':
    with open("hello.txt", 'a') as f:
            f.write("hello in chat")
    if len(sys.argv) < 6:
        print("Usage: chat.py <user_id> <task_id> <query> <deep_analysis> <questions> <user_answers>")
        with open('output.txt', 'w') as printFile:
            printFile.write("Usage: chat.py <user_id> <task_id> <query> <deep_analysis> <questions> <user_answers>")  
        # sys.exit(1)
    try:
        user_id = sys.argv[1]
        task_id = sys.argv[2]
        query = sys.argv[3]
        deep_analysis = sys.argv[4]
        questions = sys.argv[5]
        user_answers = sys.argv[6]
        print(user_id)
        print(task_id)
        print(query)
        print(deep_analysis)
        print(questions)
        print(user_answers)
        deep_analysis = True if deep_analysis == "true" else False
        with open("hello.txt", 'a') as f:
            f.write(user_id)
            f.write(task_id)
            f.write(query) 
            f.write(str(deep_analysis))
        run_chatbot(user_id, task_id, query, deep_analysis, questions, user_answers)
    except Exception as e:
        with open("hello.txt", 'a') as f:
            f.write(f"error {e}")

