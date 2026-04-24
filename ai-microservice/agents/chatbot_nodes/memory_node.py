from chatbot import get_user_memory


def memory_node(state):
    state['memory'] = get_user_memory(state['user_id'], state['task_id'])
    return state

