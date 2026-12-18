FROM python:3.12-slim-bookworm

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*
COPY --chmod=644 requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chmod=644 server.py anime_stream.py live_watch.py phone_audio.py ./

USER 65532:65532
ENV PYTHONDONTWRITEBYTECODE=1
EXPOSE 8000
CMD ["python", "server.py", "--bind", "0.0.0.0"]
