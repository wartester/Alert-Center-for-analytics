from db import embeddings_collection
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-MiniLM-L6-v2')

def isRepeatedTask(insight):
    # print("inside")
    query_embedding = model.encode(insight)

    pipeline = [
        {
            "$vectorSearch": {
                "queryVector": query_embedding.tolist(),
                "path": "embedding",
                "k": 3,
                "numCandidates": 100,
                "index": "embedding_index",
                "limit": 3,
            }
        },
        {
            "$project": {
                "text": 1,
                "score": {"$meta": "vectorSearchScore"}
            }
        }
    ]
    results = list(embeddings_collection.aggregate(pipeline))
    # print(results)
    for result in results:
        print(result['score'])
    if not results:
        return False
    
    if results[0]['score'] > 0.9:
        return True
    
    return False 



