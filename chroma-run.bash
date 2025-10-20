podman run -v ./config.yaml:/config.yaml -p 8000:8000 chromadb/chroma
# podman run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama