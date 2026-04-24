from db import memory_collection, insights_collection, deep_analysis_collection
from bson import ObjectId

def get_user_memory(user_id, task_id):
    memory = memory_collection.find_one({
        'user_id': user_id,
        'task_id': task_id
    })

    return memory['history'] if memory else []


def store_user_memory(user_id, task_id, query, response):
    memory_collection.find_one_and_update(
        {"user_id": user_id,"task_id": task_id},
        {"$push": {"history": {"query": str(query), "response": response.content}}},
        upsert=True
    )
    

def get_user_context(user_id, task_id):
    analysis = deep_analysis_collection.find_one(
        {'taskId': ObjectId(task_id)}
    )

    return analysis['data'] if analysis else ""

