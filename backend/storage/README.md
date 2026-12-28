# Ephemeral media workspace

Production files live in private Cloudflare R2 object storage, not in this directory. Use temporary per-job folders on the cloud worker only while downloading, processing and uploading output. Remove temporary files after completion or failure. Verify that the output exists in cloud storage before marking a job complete.

Local SSD storage can be added as an optional future adapter. Never commit uploaded media or expose unvalidated paths.
