# Build the Spring Boot application with the same Java version used by the project.
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /build

# Copy the Maven descriptor first so dependency layers can be cached.
COPY pom.xml ./
RUN mvn -B -DskipTests dependency:go-offline

# Copy application source and package the executable Spring Boot JAR.
COPY src ./src
RUN mvn -B -DskipTests clean package

# Run the application in a smaller Java 21 runtime image.
FROM eclipse-temurin:21-jre

WORKDIR /app

# Run as an unprivileged user.
RUN useradd --system --uid 10001 --create-home --home-dir /app spring
COPY --from=build --chown=spring:spring /build/target/*.jar /app/app.jar

USER spring

# The platform may override this with its PORT environment variable.
EXPOSE 8080

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -Dfile.encoding=UTF-8"

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
