from chatbot import get_user_context

def retriver_node(state):
    user_id = state['user_id']
    task_id = state['task_id']
    state['context'] = get_user_context(user_id,task_id)
    return state