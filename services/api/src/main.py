import numpy as np
from openai import OpenAI


class EmbeddingClient:
    def __init__(
        self,
        base_url: str = "http://127.0.0.1:8080/v1/",
        model: str = "Qwen3-Embedding-0.6B-Q8_0.gguf",
    ):
        self.client = OpenAI(base_url=base_url, api_key="")
        self.base_url = base_url
        self.model = model

    def encode_query(
        self,
        text: str,
        task: str = "Given a search query, retrieve relevant passages that answer the query best",
    ) -> list:
        prompt = f"Instruct: {task}\nQuery: {text}"
        resp = self.client.embeddings.create(input=[prompt], model=self.model)
        return resp.data[0].embedding

    def encode_documents(
        self,
        texts: list,
        batch_size: int = 1,  # Process one at a time by default
    ) -> list:
        embeddings = []

        # Process in batches to avoid server errors
        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            try:
                resp = self.client.embeddings.create(input=batch, model=self.model)
                embeddings.extend([d.embedding for d in resp.data])
            except Exception as e:
                print(f"Error processing batch {i // batch_size + 1}: {e}")
                # Fallback: process one at a time
                for text in batch:
                    try:
                        resp = self.client.embeddings.create(
                            input=[text], model=self.model
                        )
                        embeddings.append(resp.data[0].embedding)
                    except Exception as inner_e:
                        print(f"Error processing single document: {inner_e}")
                        # Return a zero embedding as fallback
                        embeddings.append([0.0] * 768)  # BGE-base has 768 dimensions

        return embeddings


embedding_client = EmbeddingClient()

query = "Need to know some Germany places?"
documents = [
    "Paris is the capital and largest city of France.",
    "Berlin is the capital of Germany.",
    '"My goal is to eliminate every line of C and C++ from Microsoft by 2030," Galen Hunt, a distinguished engineer at the company, wrote in a recent LinkedIn post that doubled as a recruitment pitch.',
]

query_emb = np.array(embedding_client.encode_query(query))
doc_embs = np.array(embedding_client.encode_documents(documents))

similarities = doc_embs @ query_emb

print(embedding_client.model)
for doc, sim in sorted(zip(documents, similarities), key=lambda x: x[1], reverse=True):
    print(f"{sim:.4f}: {doc[:50]}")
print("\n")
