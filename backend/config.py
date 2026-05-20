import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI, OpenAIEmbeddings

load_dotenv()

api_key = os.getenv("api_key")
os.environ["OPENAI_API_KEY"] = api_key

# Text-based LLMs
llm = ChatOpenAI(model="gpt-4o")
llm2 = ChatOpenAI(model="gpt-3.5-turbo")

# Embedding model
embeddings = OpenAIEmbeddings(model="text-embedding-3-small")