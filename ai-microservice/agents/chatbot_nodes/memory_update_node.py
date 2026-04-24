from chatbot import store_user_memory

def memory_update_node(state):
    store_user_memory(state['user_id'], state['task_id'], state['query'], state['response'])