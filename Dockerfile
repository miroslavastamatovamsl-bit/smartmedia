# Use the official .NET SDK image as the base image  
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build  

# Set the working directory in the container  
WORKDIR /app  

# Copy the project file and restore dependencies  
COPY *.csproj ./  
RUN dotnet restore  

# Copy the rest of the application  
COPY . ./  

# Build the application  
RUN dotnet publish -c Release -o out  

# Use a minimal runtime image for the final image  
FROM mcr.microsoft.com/dotnet/aspnet:8.0  
WORKDIR /app  
COPY --from=build /app/out ./  

# Expose the port the app will run on  
EXPOSE 80  

# Set the entry point for the container  
ENTRYPOINT ["dotnet", "SmartMedia.dll"]  
