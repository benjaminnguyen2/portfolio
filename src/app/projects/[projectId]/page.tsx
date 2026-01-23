export default async function ProjectDetails( {params}: {
    params: Promise<{ projectId: string }>;
}) { 
    const projectId = (await params).projectId;
  return (
    <html> 
      <body>
      <h1>Summary of project {projectId}</h1>
      </body>
    </html>
      
  );
}