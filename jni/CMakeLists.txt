cmake_minimum_required(VERSION 3.22)
project(edgeproc)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(edgeproc SHARED
    src/native_lib.cpp
    src/bitmap_processing.cpp
)

find_package(OpenCV REQUIRED core imgproc)

target_include_directories(edgeproc PRIVATE ${OpenCV_INCLUDE_DIRS})

find_library(log-lib log)
find_library(android-lib android)

target_link_libraries(
    edgeproc
    ${OpenCV_LIBRARIES}
    jnigraphics
    ${log-lib}
    ${android-lib}
)

