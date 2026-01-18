/*import { fileExtractionQueue } from "../../queues/fileExtraction/fileExtraction.queue";

const attachment = await prisma.fileAttachment.create({ data: ... });

await fileExtractionQueue.add("extract_file_content", { fileId: attachment.id });

return res.status(201).json(attachment);*/
