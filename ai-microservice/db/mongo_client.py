from pymongo import MongoClient
from datetime import datetime
from dotenv import load_dotenv
import os


MONGO_URI = os.getenv("MONGO_URI")
client = MongoClient(MONGO_URI)

db = client['org_db'] 
insights_collection = db["tasks"]      
dept_collection = db['departments']  
embeddings_collection  = db['embeddings'] 
deep_analysis_collection = db['analysis']
memory_collection = db['memory']
