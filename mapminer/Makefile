dev:
	nodemon --ext 'py' --exec python3 -m main

proto:
	python -m grpc_tools.protoc -I../shared/protos --python_out=protos --grpc_python_out=protos --pyi_out=protos ../shared/protos/jobs.proto
