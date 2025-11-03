import { google, drive_v3 } from 'googleapis'
import { Readable } from 'stream'

let cachedDriveClient: drive_v3.Drive | null = null

const scope = ['https://www.googleapis.com/auth/drive.file']

const parseCredentials = () => {
  const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  const jsonBase64 = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64

  if (json) {
    try {
      return JSON.parse(json)
    } catch (error) {
      console.error('Google Drive: JSON credentials parse error', error)
      return null
    }
  }

  if (jsonBase64) {
    try {
      const decoded = Buffer.from(jsonBase64, 'base64').toString('utf-8')
      return JSON.parse(decoded)
    } catch (error) {
      console.error('Google Drive: Base64 credentials decode error', error)
      return null
    }
  }

  return null
}

const getDriveClient = () => {
  if (cachedDriveClient) {
    return cachedDriveClient
  }

  const credentials = parseCredentials()
  if (!credentials) {
    console.warn(
      'Google Drive entegrasyonu devre disi: servis hesabi bilgisi bulunamadi.'
    )
    return null
  }

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: scope,
  })

  cachedDriveClient = google.drive({ version: 'v3', auth })
  return cachedDriveClient
}

export const uploadSignedDocumentToDrive = async ({
  buffer,
  filename,
  folderId = process.env.GOOGLE_DRIVE_FOLDER_ID ?? '',
}: {
  buffer: Buffer
  filename: string
  folderId?: string
}) => {
  if (!folderId) {
    console.warn(
      'Google Drive entegrasyonu devre disi: GOOGLE_DRIVE_FOLDER_ID tanimli degil.'
    )
    return
  }

  const drive = getDriveClient()
  if (!drive) {
    return
  }

  const media = {
    mimeType: 'application/pdf',
    body: Readable.from(buffer),
  }

  try {
    const response = await drive.files.create({
      requestBody: {
        name: filename,
        mimeType: 'application/pdf',
        parents: [folderId],
      },
      media,
      fields: 'id, name',
      supportsAllDrives: true,
    })

    console.info(
      'Google Drive upload completed',
      response.data?.id ?? 'unknown id'
    )
  } catch (error) {
    console.error('Google Drive upload error', error)
    throw error
  }
}
