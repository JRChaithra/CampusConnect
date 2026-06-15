@echo off
cd /d %~dp0
set MAVEN_OPTS=-Xmx512m -Xms128m -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC
call mvnw.cmd spring-boot:run -Dspring-boot.run.jvmArguments="-Xms64m -Xmx256m -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC"
