from utils import retriver

def retriverAgent(state):
    taskId = state['taskId']

    employees_info = retriver(taskId)

    return {'employees_info' : employees_info}