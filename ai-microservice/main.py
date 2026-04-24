import pandas as pd
from graphs import graph
from db import insights_collection, dept_collection, embeddings_collection, deep_analysis_collection
from datetime import datetime
from sentence_transformers import SentenceTransformer
from similaritySearch import isRepeatedTask
import json

def load_data(file_path):
    try:
        df = pd.read_csv(file_path, index_col=0)
        return df
    except:
        print(f"Error: Could not read the file at {file_path}. Please check the file path and format.")
        return None
    

df = load_data('/home/venkateshwarlu.n/Desktop/major_project/alert-center-for-analytics/ai-microservice/data/emp_data.csv')

if df is not None:
    print("Data loaded successfully")

    cols = [
        'Current Department',
        'Employee Id',
        'Employment Status',
        'Grade',
        'Job Level',
        'Current Office Area',
        'Separation Reason - Employee',
        'Separation Reason Category - Employee'
    ]

    dept_dfs = df.groupby('Current Department')
    # for dept,df in dept_dfs:
    #     print(f"Department: {dept}")
    model = SentenceTransformer('all-MiniLM-L6-v2')
    for dept, df_dept in dept_dfs:
        cols = df_dept.columns.to_list()
        row_dict_list = df_dept.to_dict(orient='records')

        initial_state = {
            "query": "Why are employees leaving the company? Identify negative reasons like bad management or lack of growth opportunities.",
            "employees": row_dict_list,
            "cols": cols,
            "dept": dept,
            "insights": [],
            "context": "",
            "hr1_opinion": "",
            "hr2_opinion": "",
            "negative_insights": [],
            "retry_count": 0,
            "emp_count": len(row_dict_list)
        }
        # print(f"\n--- Processing Department: {dept} ---")
        result = graph.invoke(initial_state)

        # print(f"\nFinal Results for {dept}:")
        # print(f"Query: {result['query']}")
        # print("\nGenerated Insights:")
        # print("\nIdentified Negative Insights:")
        if result['negative_insights']:
            for i, neg_insight in enumerate(result['negative_insights']):
                # print(f"  {i+1}. {neg_insight}")

                if isRepeatedTask(neg_insight.insightSummary):
                    print("It is repeated task, skipping...")
                    continue
                
                task = neg_insight.model_dump()
                res = embeddings_collection.insert_one({
                    "insight": task['insightSummary'],
                    "embedding": model.encode(task['insightSummary']).tolist(),
                })




                del task['category']
                del task['task_id']
                del task['number_of_employees']
                dept = task['department']
                del task['department']

                deptId = dept_collection.find_one({"name": dept})['_id']
                task['departmentId'] = deptId
                task['createdAt'] = datetime.now()
                task['updatedAt'] = None
                task['assignedAt'] = None
                task['completedAt'] = None
                task['lastUpdatedAt'] = None
                task['isArchived'] = False
                task['toDoAt'] = None
                task['inProgressAt'] = None
                task['attachments'] = []
                task['assigneeId'] = None
                task['lastChangedBy'] = None
                task['emdId'] = res.inserted_id
                taskRes = insights_collection.insert_one(task)
                
                
                anaRes = deep_analysis_collection.insert_one({
                    "taskId": taskRes.inserted_id,
                    "data": neg_insight.insightSummary + json.dumps(result['employees']) + result['hr1_opinion'] + result['hr2_opinion']
                })

                # print(anaRes.inserted_id)





                



            # print(f"\nHR1's Opinion:\n{result['hr1_opinion']}")
            # print(f"\nHR2's Opinion:\n{result['hr2_opinion']}")


    
    

