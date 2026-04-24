from db import deep_analysis_collection

def retriver(taskId):
    analysis = deep_analysis_collection.find_one(
        {'taskId': taskId}
    )

    return analysis['data'] if analysis else ""