'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createSupabaseServerActionClient } from '@/lib/supabase/server'
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service'
import crypto from 'node:crypto'
import { Buffer } from 'node:buffer'
import { PDFDocument, rgb } from 'pdf-lib'
import {
  sendSignatureEmail,
  sendSignedDocumentEmail,
} from '@/lib/email/mailer'
import { uploadSignedDocumentToDrive } from '@/lib/integrations/google-drive'

type CoordinateSignaturePlacement = {
  type: 'coordinates'
  page: number
  x: number
  yFromTop: number
  width: number
  height: number
}

type AnchorSignaturePlacement = {
  type: 'anchor'
  page: number
  base: {
    x: number
    yFromTop: number
  }
  offsetX: number
  offsetY: number
  width: number
  height: number
}

type SignaturePlacement =
  | CoordinateSignaturePlacement
  | AnchorSignaturePlacement

const CONTRACT_TEMPLATE_CONFIG: Record<
  string,
  {
    templatePath: string
    signature: SignaturePlacement
  }
> = {
  'Satilik Yetki Belgesi': {
    templatePath: 'templates/satiliklarda_yetki_belgesi_sozlesmesi-tr.pdf',
    signature: {
      type: 'anchor',
      page: 0,
      base: {
        x: 127.8906,
        yFromTop: 730,
      },
      offsetX: 10,
      offsetY: -20,
      width: 169.6094,
      height: 35,
    },
  },
}

export type ActionResult<T = unknown> = {
  success?: boolean
  error?: string
  data?: T
}

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()

const parseVcardFile = (raw: string) => {
  const cards = raw.split(/BEGIN:VCARD/i).slice(1)
  const contacts: Array<{
    fullName?: string
    phone?: string
    email?: string
    metadata: Record<string, string>
  }> = []

  for (const card of cards) {
    const [content] = card.split(/END:VCARD/i)
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)

    if (lines.length === 0) continue

    const metadata: Record<string, string> = {}
    let fullName: string | undefined
    let phone: string | undefined
    let email: string | undefined

    for (const line of lines) {
      const [keyPart, ...valueParts] = line.split(':')
      if (!keyPart || valueParts.length === 0) continue
      const key = keyPart.toUpperCase()
      const value = valueParts.join(':').trim()

      metadata[key] = value

      if (key.startsWith('FN')) {
        fullName = value
      } else if (key.startsWith('TEL')) {
        const digits = value.replace(/[^\d+]/g, '')
        if (!phone) {
          phone = digits
        }
      } else if (key.startsWith('EMAIL')) {
        email = value
      }
    }

    if (!fullName && phone) {
      fullName = phone
    }

    if (fullName || phone || email) {
      contacts.push({ fullName, phone, email, metadata })
    }
  }

  return contacts
}

export async function signInAction(
  prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const email = (formData.get('email') as string | null)?.trim()
  const password = formData.get('password') as string | null

  if (!email || !password) {
    return { error: 'E-posta ve sifre zorunludur.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: error.message }
  }

  redirect('/')
}

export async function signOutAction() {
  const supabase = await createSupabaseServerActionClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function requestPasswordResetAction(
  prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const email = (formData.get('email') as string | null)?.trim()

  if (!email) {
    return { error: 'E-posta adresi zorunludur.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return {
      error: 'Giris yapmadan sifre talebi olusturamazsiniz. Lutfen yoneticiyle iletisime gecin.',
    }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', session.user.id)
    .maybeSingle()

  if (!profile) {
    return {
      error: 'Profiliniz bulunamadi. Lutfen yoneticiye haber verin ve kullanici kaydinizi kontrol edin.',
    }
  }

  const { error } = await supabase.from('reset_requests').insert({
    user_id: profile.id,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

export async function createCustomerAction(
  prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const firstName = (formData.get('first_name') as string | null)?.trim()
  const lastName = (formData.get('last_name') as string | null)?.trim()
  const nationalId = (formData.get('national_id') as string | null)?.trim()

  if (!firstName || !lastName || !nationalId) {
    return { error: 'Ad, soyad ve TC kimlik zorunludur.' }
  }

  const email = (formData.get('email') as string | null)?.trim() ?? null
  const phone = (formData.get('phone') as string | null)?.trim() ?? null
  const city = (formData.get('city') as string | null)?.trim() ?? null
  const district = (formData.get('district') as string | null)?.trim() ?? null
  const postalCode = (formData.get('postal_code') as string | null)?.trim() ?? null
  const address = (formData.get('address') as string | null)?.trim() ?? null

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi. Lutfen yeniden giris yapin.' }
  }

  const payload = {
    agent_id: session.user.id,
    first_name: firstName,
    last_name: lastName,
    national_id: nationalId,
    email,
    phone,
    city,
    district,
    postal_code: postalCode,
    address,
  }

  const { error } = await supabase.from('customers').insert(payload)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/customers')
  revalidatePath('/musterilerim')
  return { success: true }
}

export async function updateCustomerAction(
  prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const customerId = (formData.get('customer_id') as string | null)?.trim()

  if (!customerId) {
    return { error: 'Gorsel yuklenemedi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi. Lutfen yeniden giris yapin.' }
  }

  const { data: customerRecord } = await supabase
    .from('customers')
    .select('agent_id')
    .eq('id', customerId)
    .maybeSingle()

  if (!customerRecord || customerRecord.agent_id !== session.user.id) {
    return { error: 'Bu musteri kaydina erisim yetkiniz yok.' }
  }

  const payload = {
    first_name: (formData.get('first_name') as string | null)?.trim() ?? null,
    last_name: (formData.get('last_name') as string | null)?.trim() ?? null,
    national_id: (formData.get('national_id') as string | null)?.trim() ?? null,
    email: (formData.get('email') as string | null)?.trim() ?? null,
    phone: (formData.get('phone') as string | null)?.trim() ?? null,
    city: (formData.get('city') as string | null)?.trim() ?? null,
    district: (formData.get('district') as string | null)?.trim() ?? null,
    postal_code: (formData.get('postal_code') as string | null)?.trim() ?? null,
    address: (formData.get('address') as string | null)?.trim() ?? null,
    updated_at: new Date().toISOString(),
  }

  const { error } = await supabase
    .from('customers')
    .update(payload)
    .eq('id', customerId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/customers')
  revalidatePath('/musterilerim')
  return { success: true }
}

export async function deleteCustomerAction(
  formData: FormData
): Promise<ActionResult> {
  const customerId = (formData.get('customer_id') as string | null)?.trim()

  if (!customerId) {
    return { error: 'Silinecek musteri bulunamadi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle()

  const serviceSupabase = createSupabaseServiceRoleClient()

  const { data: customerRecord, error: lookupError } = await serviceSupabase
    .from('customers')
    .select('id, agent_id')
    .eq('id', customerId)
    .maybeSingle()

  if (lookupError) {
    return { error: lookupError.message }
  }

  if (!customerRecord) {
    return { error: 'Musteri kaydi bulunamadi.' }
  }

  const isAdmin = profile?.role === 'admin'

  if (!isAdmin && customerRecord.agent_id !== session.user.id) {
    return {
      error: 'Bu musteri kaydini silme yetkiniz bulunmuyor.',
    }
  }

  const { error } = await serviceSupabase
    .from('customers')
    .delete()
    .eq('id', customerId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/customers')
  revalidatePath('/musterilerim')
  revalidatePath('/documents')
  return { success: true }
}

export async function uploadDocumentAction(
  prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const title = (formData.get('title') as string | null)?.trim()
  const contractType = (formData.get('contract_type') as string | null)?.trim()
  const customerId = (formData.get('customer_id') as string | null)?.trim()
  const pdfFile = formData.get('pdf_file') as File | null

  if (!title || !contractType || !customerId) {
    return { error: 'Belge basligi, sozlesme turu ve musteri zorunludur.' }
  }

  if (!pdfFile || pdfFile.size === 0) {
    return { error: 'PDF dosyasi secilmelidir.' }
  }

  const parseNumberField = (
    value: FormDataEntryValue | null,
    field: string
  ): number => {
    if (value == null) {
      throw new Error(`${field} alanı zorunludur.`)
    }
    const parsed = Number(value)
    if (!Number.isFinite(parsed)) {
      throw new Error(`${field} sayısal bir değer olmalıdır.`)
    }
    return parsed
  }

  let signaturePage = 0
  let signatureX = 0
  let signatureYFromTop = 0
  let signatureWidth = 0
  let signatureHeight = 0

  try {
    signaturePage = parseNumberField(formData.get('signature_page'), 'Sayfa')
    signatureX = parseNumberField(formData.get('signature_x'), 'X koordinatı')
    signatureYFromTop = parseNumberField(
      formData.get('signature_y_from_top'),
      'Y koordinatı'
    )
    signatureWidth = parseNumberField(
      formData.get('signature_width'),
      'Genislik'
    )
    signatureHeight = parseNumberField(
      formData.get('signature_height'),
      'Yukseklik'
    )
  } catch (parseError) {
    if (parseError instanceof Error) {
      return { error: parseError.message }
    }
    return { error: 'Imza koordinatlari okunamadi.' }
  }

  if (signatureWidth <= 0 || signatureHeight <= 0) {
    return {
      error: 'Imza genislik ve yukseklik degerleri sifirdan buyuk olmalidir.',
    }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi. Lutfen yeniden giris yapin.' }
  }

  const { data: customerRecord } = await supabase
    .from('customers')
    .select('id, agent_id')
    .eq('id', customerId)
    .maybeSingle()

  if (!customerRecord || customerRecord.agent_id !== session.user.id) {
    return { error: 'Bu musteri kaydina erisim yetkiniz yok.' }
  }

  const serviceSupabase = createSupabaseServiceRoleClient()
  const documentId = crypto.randomUUID()
  const filePath = `uploads/${session.user.id}/${documentId}.pdf`

  try {
    const arrayBuffer = await pdfFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const { error: uploadError } = await serviceSupabase.storage
      .from('documents')
      .upload(filePath, buffer, {
        contentType: pdfFile.type || 'application/pdf',
        upsert: true,
      })

    if (uploadError) {
      console.error('uploadDocumentAction storage upload error', uploadError)
      return {
        error:
          'PDF dosyasi yuklenemedi. Supabase Storage erisim izinlerini kontrol edin.',
      }
    }
  } catch (fileError) {
    console.error('uploadDocumentAction file processing error', fileError)
    return { error: 'PDF dosyasi islenirken bir hata olustu.' }
  }

  const payload = {
    id: documentId,
    agent_id: session.user.id,
    customer_id: customerId,
    title,
    file_path: filePath,
    status: 'draft' as const,
    contract_type: contractType,
    template_path: null as string | null,
    signature_page: signaturePage,
    signature_x: signatureX,
    signature_y_from_top: signatureYFromTop,
    signature_width: signatureWidth,
    signature_height: signatureHeight,
  }

  const { error } = await serviceSupabase.from('documents').insert(payload)

  if (error) {
    console.error('uploadDocumentAction insert error', error)
    return { error: error.message }
  }

  revalidatePath('/documents')
  revalidatePath('/')
  return { success: true }
}

export async function sendDocumentForSignatureAction(formData: FormData) {
  const documentId = (formData.get('document_id') as string | null)?.trim()
  const verificationMethod =
    (formData.get('verification_method') as string | null)?.trim() ?? 'email'

  if (!documentId) {
    return
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return
  }

  const { data: document, error: documentError } = await supabase
    .from('documents')
    .select(
      'id, status, title, agent_id, customers(email, first_name, last_name)'
    )
    .eq('id', documentId)
    .maybeSingle()

  if (documentError || !document) {
    return
  }

  if (document.agent_id !== session.user.id && document.status === 'draft') {
    return
  }

  if (document.status === 'signed') {
    return
  }

  const token = crypto.randomUUID()

  const { data: request, error: requestError } = await supabase
    .from('signature_requests')
    .insert({
      document_id: documentId,
      request_token: token,
      verification_method: verificationMethod,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    })
    .select('id')
    .single()

  if (requestError || !request) {
    return
  }

  await supabase
    .from('documents')
    .update({ status: 'pending', signature_request_id: request.id })
    .eq('id', documentId)

  if (verificationMethod === 'email' && document.customers?.email) {
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ??
      process.env.APP_URL ??
      'http://localhost:3000'

    const customerName = document.customers.first_name
      ? `${document.customers.first_name} ${document.customers.last_name ?? ''}`.trim()
      : null

    const signatureLink = `${appUrl.replace(/\/$/, '')}/sign/${token}`

    try {
      await sendSignatureEmail({
        to: document.customers.email,
        customerName,
        documentTitle: document.title ?? 'Sozlesme',
        signatureLink,
      })
    } catch (emailError) {
      console.error('sendSignatureEmail error', emailError)
    }
  }

  revalidatePath('/documents')
  revalidatePath('/')
}

export async function approveResetRequestAction(formData: FormData) {
  const requestId = (formData.get('request_id') as string | null)?.trim()
  const newPassword = (formData.get('new_password') as string | null)?.trim()

  if (!requestId || !newPassword) {
    return
  }

  const supabase = createSupabaseServiceRoleClient()
  const { data: request } = await supabase
    .from('reset_requests')
    .select('id, user_id')
    .eq('id', requestId)
    .maybeSingle()

  if (!request) {
    return
  }

  await supabase.auth.admin.updateUserById(request.user_id, {
    password: newPassword,
  })

  await supabase
    .from('reset_requests')
    .update({ status: 'approved', updated_at: new Date().toISOString() })
    .eq('id', requestId)

  revalidatePath('/settings')
}

export async function rejectResetRequestAction(formData: FormData) {
  const requestId = (formData.get('request_id') as string | null)?.trim()

  if (!requestId) {
    return
  }

  const supabase = createSupabaseServiceRoleClient()
  await supabase
    .from('reset_requests')
    .update({ status: 'rejected', updated_at: new Date().toISOString() })
    .eq('id', requestId)

  revalidatePath('/settings')
}

export async function deleteUserAction(
  formData: FormData
): Promise<ActionResult> {
  const userId = (formData.get('user_id') as string | null)?.trim()

  if (!userId) {
    return { error: 'Silinecek kullanici secilemedi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    return { error: 'Sadece yoneticiler kullanici silebilir.' }
  }

  const serviceSupabase = createSupabaseServiceRoleClient()

  try {
    await serviceSupabase.auth.admin.deleteUser(userId)
    await serviceSupabase.from('profiles').delete().eq('id', userId)
  } catch (error) {
    console.error('deleteUserAction error', error)
    return { error: 'Kullanici silinirken bir hata olustu.' }
  }

  revalidatePath('/settings')
  revalidatePath('/kullanicilar')
  return { success: true }
}

export async function completeSignatureAction(
  prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const token = (formData.get('token') as string | null)?.trim()
  const signedBy = (formData.get('signed_by') as string | null)?.trim()
  const nationalId = (formData.get('national_id') as string | null)?.trim()
  const signatureData = formData.get('signature_data') as string | null
  const latitudeRaw = (formData.get('latitude') as string | null)?.trim()
  const longitudeRaw = (formData.get('longitude') as string | null)?.trim()

  const latitude = latitudeRaw ? Number(latitudeRaw) : Number.NaN
  const longitude = longitudeRaw ? Number(longitudeRaw) : Number.NaN

  if (
    !token ||
    !signedBy ||
    !nationalId ||
    !signatureData ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return {
      error:
        'Tum alanlar zorunludur. Lutfen konum izinlerinin verildiginden ve imzanin dolduruldugundan emin olun.',
    }
  }

  const supabase = createSupabaseServiceRoleClient()

  const { data: request } = await supabase
    .from('signature_requests')
    .select(
      `id,
       document_id,
       documents (
         file_path,
         agent_id,
         contract_type,
         template_path,
         title,
         signature_page,
         signature_x,
         signature_y_from_top,
         signature_width,
         signature_height,
         customers ( email, first_name, last_name )
       )`
    )
    .eq('request_token', token)
    .maybeSingle()

  if (!request || !request.documents?.file_path) {
    return { error: 'Gorsel yuklenemedi.' }
  }

  const documentRecord = request.documents

  const signaturePath = `signatures/${request.id}/${crypto.randomUUID()}.png`
  const base64Data = signatureData.replace(/^data:image\/png;base64,/, '')
  const buffer = Buffer.from(base64Data, 'base64')

  const storage = supabase.storage.from('documents')
  const { error: signatureUploadError } = await storage.upload(signaturePath, buffer, {
    contentType: 'image/png',
    upsert: true,
  })

  if (signatureUploadError) {
    return { error: signatureUploadError.message }
  }

  const revertSignatureUpload = async () => {
    const { error: removeError } = await storage.remove([signaturePath])
    if (removeError) {
      console.error('completeSignatureAction revert remove error', removeError)
    }
  }

  const { error: insertError } = await supabase.from('signatures').insert({
    signature_request_id: request.id,
    signed_by: signedBy,
    national_id: nationalId,
    signature_image_path: signaturePath,
    latitude,
    longitude,
  })

  if (insertError) {
    await revertSignatureUpload()
    return { error: insertError.message }
  }

  await supabase
    .from('signature_requests')
    .update({ completed_at: new Date().toISOString() })
    .eq('id', request.id)

  await supabase
    .from('documents')
    .update({ status: 'signed' })
    .eq('id', request.document_id)

  await supabase.from('audit_logs').insert({
    entity_type: 'signature',
    entity_id: request.id,
    action: 'completed',
    metadata: { signed_by: signedBy, latitude, longitude },
  })

  let finalPdfBuffer: Buffer | null = null

  const { data: pdfResponse, error: downloadError } = await storage.download(
    documentRecord.file_path
  )

  if (downloadError || !pdfResponse) {
    await revertSignatureUpload()
    return {
      error: 'Imzali PDF indirilemedi. Supabase Storage erisimini kontrol edin.',
    }
  }

  try {
    const pdfBytes = await pdfResponse.arrayBuffer()
    const pdfDoc = await PDFDocument.load(Buffer.from(pdfBytes))

    const documentPlacementAvailable =
      documentRecord.signature_page != null &&
      documentRecord.signature_x != null &&
      documentRecord.signature_y_from_top != null &&
      documentRecord.signature_width != null &&
      documentRecord.signature_height != null

    let signaturePlacement: SignaturePlacement | null = null

    if (documentPlacementAvailable) {
      signaturePlacement = {
        type: 'coordinates',
        page: Number(documentRecord.signature_page),
        x: Number(documentRecord.signature_x),
        yFromTop: Number(documentRecord.signature_y_from_top),
        width: Number(documentRecord.signature_width),
        height: Number(documentRecord.signature_height),
      }
    }

    if (
      !signaturePlacement &&
      documentRecord.contract_type &&
      CONTRACT_TEMPLATE_CONFIG[documentRecord.contract_type]
    ) {
      signaturePlacement =
        CONTRACT_TEMPLATE_CONFIG[documentRecord.contract_type].signature
    }

    if (!signaturePlacement) {
      await revertSignatureUpload()
      return {
        error:
          'Bu sozlesme icin imza koordinati tanimli degil. Lutfen yonetici ile iletisime gecin.',
      }
    }

    if (signaturePlacement.page >= pdfDoc.getPageCount()) {
      await revertSignatureUpload()
      return {
        error:
          'Imza icin belirtilen sayfa bulunamadi. Sablon ayarlarini kontrol edin.',
      }
    }

    const targetPage = pdfDoc.getPage(signaturePlacement.page)
    const pageHeight = targetPage.getHeight()

    let drawConfig: { x: number; y: number; width: number; height: number }

    if (signaturePlacement.type === 'coordinates') {
      const drawY = Math.max(
        pageHeight - signaturePlacement.yFromTop - signaturePlacement.height,
        0
      )

      drawConfig = {
        x: signaturePlacement.x,
        y: drawY,
        width: signaturePlacement.width,
        height: signaturePlacement.height,
      }
    } else {
      const targetTopFromTop =
        signaturePlacement.base.yFromTop - signaturePlacement.offsetY
      const drawY = Math.max(
        pageHeight - targetTopFromTop - signaturePlacement.height,
        0
      )

      drawConfig = {
        x: signaturePlacement.base.x + signaturePlacement.offsetX,
        y: drawY,
        width: signaturePlacement.width,
        height: signaturePlacement.height,
      }
    }

    const signatureImage = await pdfDoc.embedPng(buffer)
    targetPage.drawImage(signatureImage, drawConfig)

    finalPdfBuffer = Buffer.from(await pdfDoc.save())

    const { error: uploadError } = await storage.upload(
      documentRecord.file_path,
      finalPdfBuffer,
      {
        contentType: 'application/pdf',
        upsert: true,
      }
    )

    if (uploadError) {
      console.error('completeSignatureAction upload pdf error', uploadError)
      await revertSignatureUpload()
      return {
        error: 'Imzali PDF Supabase Storage uzerine kaydedilemedi.',
      }
    }
  } catch (pdfError) {
    console.error('completeSignatureAction pdf error', pdfError)
    await revertSignatureUpload()
    return {
      error: 'Imza PDF uzerine eklenirken bir hata olustu.',
    }
  }

  const normalizedFilename =
    (documentRecord.title ?? 'imzali-belge')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'imzali-belge'

  const customerEmail = documentRecord.customers?.email ?? null
  const customerName = documentRecord.customers
    ? `${documentRecord.customers.first_name ?? ''} ${documentRecord.customers.last_name ?? ''}`
        .trim()
        .replace(/\s+/g, ' ') || null
    : null

  if (customerEmail) {
    let attachmentBuffer = finalPdfBuffer

    if (!attachmentBuffer) {
      const { data: finalPdfDownload } = await storage.download(
        documentRecord.file_path
      )
      if (finalPdfDownload) {
        attachmentBuffer = Buffer.from(
          await finalPdfDownload.arrayBuffer()
        )
      }
    }

    let signedDownloadUrl: string | null = null
    try {
      const { data: signedUrlData, error: signedUrlError } =
        await storage.createSignedUrl(documentRecord.file_path, 60 * 60 * 24)
      if (!signedUrlError) {
        signedDownloadUrl = signedUrlData?.signedUrl ?? null
      }
    } catch (signedUrlError) {
      console.error('completeSignatureAction signed url error', signedUrlError)
    }

    try {
      await sendSignedDocumentEmail({
        to: customerEmail,
        customerName,
        documentTitle: documentRecord.title ?? 'Belge',
        signedAt: new Date().toISOString(),
        downloadUrl: signedDownloadUrl,
        attachment: attachmentBuffer
          ? {
              filename: `${normalizedFilename}.pdf`,
              content: attachmentBuffer,
            }
          : undefined,
      })
    } catch (emailError) {
      console.error('sendSignedDocumentEmail error', emailError)
    }
  }

  if (finalPdfBuffer) {
    try {
      await uploadSignedDocumentToDrive({
        buffer: finalPdfBuffer,
        filename: `${normalizedFilename}-${request.id}.pdf`,
      })
    } catch (driveError) {
      console.error('uploadSignedDocumentToDrive error', driveError)
    }
  }

  revalidatePath(`/sign/${token}`)
  revalidatePath('/documents')
  revalidatePath('/')
  return { success: true }
}

export async function clearCookiesAction() {
  type CookieStore = Awaited<ReturnType<typeof cookies>>

  const hasGetAll = (
    store: unknown
  ): store is {
    getAll(): Array<{ name: string }>
  } => {
    return (
      typeof store === 'object' &&
      store !== null &&
      typeof (store as { getAll?: unknown }).getAll === 'function'
    )
  }

  const hasDelete = (
    store: unknown
  ): store is {
    delete(
      name: string | ({ name: string } & Record<string, unknown>)
    ): void | Promise<void>
  } => {
    return (
      typeof store === 'object' &&
      store !== null &&
      typeof (store as { delete?: unknown }).delete === 'function'
    )
  }

  let cookieStore: CookieStore | undefined
  try {
    cookieStore = await cookies()
  } catch {
    cookieStore = undefined
  }

  const allCookies = hasGetAll(cookieStore) ? cookieStore.getAll() : []

  for (const cookie of allCookies) {
    if (!cookie?.name) continue
    if (!hasDelete(cookieStore)) continue

    try {
      await cookieStore.delete(cookie.name)
    } catch {
      await cookieStore.delete({ name: cookie.name })
    }
  }
}

export async function getCustomerByIdForServer(id: string) {
  const supabase = createSupabaseServiceRoleClient()

  const { data, error } = await supabase
    .from('customers')
    .select(
      'id, agent_id, first_name, last_name, national_id, email, phone, city, district, postal_code, address, created_at, updated_at'
    )
    .eq('id', id)
    .maybeSingle()

  if (error) {
    console.error('getCustomerByIdForServer error', error)
    return null
  }

  return data
}
export async function deleteDocumentAction(
  formData: FormData
): Promise<ActionResult> {
  const documentId = (formData.get('document_id') as string | null)?.trim()

  if (!documentId) {
    return { error: 'Silinecek sozlesme bulunamadi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle()

  const serviceSupabase = createSupabaseServiceRoleClient()

  const { data: documentRecord, error: lookupError } = await serviceSupabase
    .from('documents')
    .select('id, agent_id, file_path')
    .eq('id', documentId)
    .maybeSingle()

  if (lookupError) {
    return { error: lookupError.message }
  }

  if (!documentRecord) {
    return { error: 'Sozlesme kaydi bulunamadi.' }
  }

  const isAdmin = profile?.role === 'admin'

  if (!isAdmin && documentRecord.agent_id !== session.user.id) {
    return { error: 'Bu sozlesmeyi silme yetkiniz bulunmuyor.' }
  }

  if (documentRecord.file_path) {
    const { error: removeError } = await serviceSupabase.storage
      .from('documents')
      .remove([documentRecord.file_path])

    if (removeError && removeError.message !== 'Object not found') {
      console.warn('deleteDocumentAction storage remove error', removeError)
    }
  }

  const { error } = await serviceSupabase
    .from('documents')
    .delete()
    .eq('id', documentId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/documents')
  revalidatePath('/musterilerim')
  return { success: true }
}

export async function upsertRegionAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const city = (formData.get('city') as string | null)?.trim()
  const district = (formData.get('district') as string | null)?.trim()
  const neighborhood = (formData.get('neighborhood') as string | null)?.trim()
  const regionId = (formData.get('region_id') as string | null)?.trim() ?? undefined

  if (!city || !district) {
    return { error: 'Sehir ve ilce alanlari zorunludur.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  if (regionId) {
    const { error } = await supabase
      .from('regions')
      .update({
        city,
        district,
        neighborhood: neighborhood ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', regionId)
      .eq('profile_id', userId)

    if (error) {
      return { error: error.message }
    }
  } else {
    const { error } = await supabase.from('regions').insert({
      profile_id: userId,
      city,
      district,
      neighborhood: neighborhood ?? null,
    })

    if (error) {
      return { error: error.message }
    }
  }

  revalidatePath('/kesfet')
  revalidatePath('/')
  return { success: true }
}

export async function enqueueScrapeJobAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const city = (formData.get('city') as string | null)?.trim()
  const district = (formData.get('district') as string | null)?.trim()
  const neighborhood = (formData.get('neighborhood') as string | null)?.trim()
  const regionId = (formData.get('region_id') as string | null)?.trim() ?? null

  if (!city || !district) {
    return { error: 'Scraper icin sehir ve ilce zorunludur.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const searchParams = {
    city,
    district,
    neighborhood: neighborhood ?? undefined,
    created_from: new Date().toISOString(),
  }

  const { error } = await supabase.from('scrape_jobs').insert({
    profile_id: userId,
    region_id: regionId,
    source: 'sahibinden',
    search_params: searchParams,
    status: 'pending',
    scheduled_at: new Date().toISOString(),
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/kesfet')
  return { success: true }
}

export async function createManualListingAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const title = (formData.get('title') as string | null)?.trim()
  const priceValue = (formData.get('price') as string | null)?.trim()
  const currency = (formData.get('currency') as string | null)?.trim() || 'TRY'
  const description = (formData.get('description') as string | null)?.trim()
  const contactId = (formData.get('contact_id') as string | null)?.trim()
  const url = (formData.get('url') as string | null)?.trim()

  if (!title) {
    return { error: 'Baslik zorunludur.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const price = priceValue ? Number(priceValue.replace(/[^\d.-]/g, '')) : null

  const { error } = await supabase.from('listings_manual').insert({
    profile_id: userId,
    title,
    description: description ?? null,
    price,
    currency,
    contact_id: contactId ?? null,
    url: url ?? null,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/kesfet')
  revalidatePath('/raporlar')
  return { success: true }
}

export async function importContactsFromVcfAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult<{ imported: number }>> {
  const formData = args.length === 2 ? args[1] : args[0]
  const file = formData.get('vcf') as File | null
  const consent = formData.get('consent') === 'on'

  if (!file) {
    return { error: 'VCard dosyasi secilmedi.' }
  }

  if (!consent) {
    return { error: 'KVKK onayi olmadan kisi yuklenemez.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer())
  const parsed = parseVcardFile(rawBuffer.toString('utf-8'))

  if (parsed.length === 0) {
    return { error: 'Gorsel yuklenemedi.' }
  }

  const rows = parsed.map((entry) => ({
    profile_id: userId,
    full_name: entry.fullName ?? 'Isimsiz Kisi',
    phone: entry.phone ?? null,
    email: entry.email ?? null,
    source: 'vcf',
    kvkk_consent: true,
    consent_obtained_at: new Date().toISOString(),
    metadata: entry.metadata,
  }))

  const { error } = await supabase.from('contacts').insert(rows, { defaultToNull: true })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/profil')
  revalidatePath('/kesfet')
  return { success: true, data: { imported: rows.length } }
}

export async function upsertProfileBioAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const fullName = (formData.get("full_name") as string | null)?.trim()
  const headline = (formData.get("headline") as string | null)?.trim()
  const bio = (formData.get("bio") as string | null)?.trim()
  const phone = (formData.get("phone") as string | null)?.trim()
  const email = (formData.get("email") as string | null)?.trim()
  const whatsapp = (formData.get("whatsapp") as string | null)?.trim()
  const instagram = (formData.get("instagram") as string | null)?.trim()
  const facebook = (formData.get("facebook") as string | null)?.trim()
  const twitter = (formData.get("twitter") as string | null)?.trim()
  const linkedin = (formData.get("linkedin") as string | null)?.trim()
  const website = (formData.get("website") as string | null)?.trim()
  const existingSlugField = (formData.get("slug") as string | null)?.trim()
  const expertise = (formData.get("expertise_tags") as string | null)
    ?.split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  const avatarImageValue = formData.get("avatar_image")
  const coverImageValue = formData.get("cover_image")
  const removeAvatar = (formData.get("remove_avatar") as string | null) === '1'
  const removeCover = (formData.get("remove_cover") as string | null) === '1'

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { data: existingProfile, error: existingProfileError } = await supabase
    .from('profiles')
    .select('slug, cover_image_url, avatar_url')
    .eq('id', userId)
    .maybeSingle<{ slug: string | null; cover_image_url: string | null; avatar_url: string | null }>()

  if (existingProfileError) {
    return { error: existingProfileError.message }
  }

  if (!existingProfile) {
    return { error: 'Profil bulunamadi.' }
  }

  let slug = existingSlugField || existingProfile.slug
  if (!slug && fullName) {
    slug = `${slugify(fullName)}-${crypto.randomUUID().slice(0, 6)}`
  }

  const avatarFile =
    avatarImageValue instanceof File && avatarImageValue.size > 0 ? avatarImageValue : null
  const coverFile =
    coverImageValue instanceof File && coverImageValue.size > 0 ? coverImageValue : null

  const serviceSupabase = createSupabaseServiceRoleClient()
  const bucketName = 'profile-media'

  const ensureBucket = async () => {
    const { data, error } = await serviceSupabase.storage.getBucket(bucketName)
    if (!data) {
      const { error: createError } = await serviceSupabase.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: 10 * 1024 * 1024,
      })
      if (createError && !/already exists/i.test(createError.message)) {
        throw createError
      }
    }
  }

  const extractStoragePath = (url: string | null) => {
    if (!url) return null
    try {
      const parsed = new URL(url)
      const match = parsed.pathname.match(/\/storage\/v1\/object\/public\/(.+)/)
      if (match?.[1]) {
        return decodeURIComponent(match[1])
      }
      return decodeURIComponent(parsed.pathname.replace(/^\/+/, ''))
    } catch {
      return url
    }
  }

  let coverImageUrl = existingProfile.cover_image_url ?? null
  let avatarUrl = existingProfile.avatar_url ?? null

  try {
    if (removeAvatar && avatarUrl) {
      const existingPath = extractStoragePath(avatarUrl)
      if (existingPath) {
        await serviceSupabase.storage.from(bucketName).remove([existingPath])
      }
      avatarUrl = null
    }

    if (removeCover && coverImageUrl) {
      const existingPath = extractStoragePath(coverImageUrl)
      if (existingPath) {
        await serviceSupabase.storage.from(bucketName).remove([existingPath])
      }
      coverImageUrl = null
    }

    if (avatarFile) {
      await ensureBucket()
      const extension =
        avatarFile.name?.split('.')?.pop()?.toLowerCase()?.replace(/[^a-z0-9]/g, '') || 'jpg'
      const objectPath = `${userId}/avatar-${crypto.randomUUID().slice(0, 8)}.${extension}`
      const arrayBuffer = await avatarFile.arrayBuffer()
      const upload = await serviceSupabase.storage
        .from(bucketName)
        .upload(objectPath, Buffer.from(arrayBuffer), {
          upsert: true,
          contentType: avatarFile.type || `image/${extension}`,
        })

      if (upload.error) {
        return { error: upload.error.message }
      }

      if (existingProfile.avatar_url) {
        const existingPath = extractStoragePath(existingProfile.avatar_url)
        if (existingPath && existingPath !== objectPath) {
          await serviceSupabase.storage.from(bucketName).remove([existingPath])
        }
      }

      const { data: publicData } = serviceSupabase.storage
        .from(bucketName)
        .getPublicUrl(objectPath)

      avatarUrl = publicData.publicUrl
    }

    if (coverFile) {
      await ensureBucket()
      const extension =
        coverFile.name?.split('.')?.pop()?.toLowerCase()?.replace(/[^a-z0-9]/g, '') || 'jpg'
      const objectPath = `${userId}/cover-${crypto.randomUUID().slice(0, 8)}.${extension}`
      const arrayBuffer = await coverFile.arrayBuffer()
      const upload = await serviceSupabase.storage
        .from(bucketName)
        .upload(objectPath, Buffer.from(arrayBuffer), {
          upsert: true,
          contentType: coverFile.type || `image/${extension}`,
        })

      if (upload.error) {
        return { error: upload.error.message }
      }

      if (existingProfile.cover_image_url) {
        const existingPath = extractStoragePath(existingProfile.cover_image_url)
        if (existingPath && existingPath !== objectPath) {
          await serviceSupabase.storage.from(bucketName).remove([existingPath])
        }
      }

      const { data: publicData } = serviceSupabase.storage
        .from(bucketName)
        .getPublicUrl(objectPath)

      coverImageUrl = publicData.publicUrl
    }
  } catch (error) {
    if (error instanceof Error) {
      return { error: `Gorsel yuklenemedi: ${error.message}` }
    }
    return { error: 'Gorsel yuklenemedi.' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName ?? null,
      headline: headline ?? null,
      bio: bio ?? null,
      phone: phone ?? null,
      email: email ?? null,
      whatsapp: whatsapp ?? null,
      instagram: instagram ?? null,
      facebook: facebook ?? null,
      twitter: twitter ?? null,
      linkedin: linkedin ?? null,
      website: website ?? null,
      slug: slug ?? null,
      expertise_tags: expertise?.length ? expertise : null,
      cover_image_url: coverImageUrl,
      avatar_url: avatarUrl,
    })
    .eq('id', userId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/profil')
  revalidatePath('/')
  const slugsToRevalidate = new Set<string>()
  if (existingProfile.slug) {
    slugsToRevalidate.add(existingProfile.slug)
  }
  if (slug) {
    slugsToRevalidate.add(slug)
  }
  slugsToRevalidate.forEach((slugToRevalidate) => {
    revalidatePath(`/p/${slugToRevalidate}`)
  })

  return { success: true, data: { slug } }
}
export async function markNotificationReadAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const notificationId = (formData.get('notification_id') as string | null)?.trim()

  if (!notificationId) {
    return { error: 'Bildirim bulunamadi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('profile_id', userId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/')
  revalidatePath('/profil')
  return { success: true }
}

export async function registerPushSubscriptionAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const endpoint = (formData.get('endpoint') as string | null)?.trim()
  const authKey = (formData.get('auth') as string | null)?.trim()
  const p256dh = (formData.get('p256dh') as string | null)?.trim()
  const userAgent = (formData.get('user_agent') as string | null)?.trim()

  if (!endpoint || !authKey || !p256dh) {
    return { error: 'Push subscription verisi eksik.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      profile_id: userId,
      endpoint,
      auth: authKey,
      p256dh,
      user_agent: userAgent ?? null,
      last_used_at: new Date().toISOString(),
    },
    { onConflict: 'endpoint' }
  )

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

export async function generateReportAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult<{ reportId: string }>> {
  const formData = args.length === 2 ? args[1] : args[0]
  const title = (formData.get('title') as string | null)?.trim()
  const summary = (formData.get('summary') as string | null)?.trim()
  const regionId = (formData.get('region_id') as string | null)?.trim()
  const externalListingId = (formData.get('external_listing_id') as string | null)?.trim()
  const manualListingId = (formData.get('manual_listing_id') as string | null)?.trim()
  const comparablesRaw = (formData.get('comparables') as string | null)?.trim()

  if (!title) {
    return { error: 'Rapor basligi zorunludur.' }
  }

  let comparables: unknown = []
  if (comparablesRaw) {
    try {
      comparables = JSON.parse(comparablesRaw)
    } catch (error) {
      console.warn('generateReportAction comparables parse error', error)
    }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { data, error } = await supabase
    .from('reports')
    .insert({
      profile_id: userId,
      region_id: regionId ?? null,
      external_listing_id: externalListingId ?? null,
      manual_listing_id: manualListingId ?? null,
      title,
      summary: summary ?? null,
      comparables: Array.isArray(comparables) ? comparables : [],
      status: 'draft',
    })
    .select('id')
    .single()

  if (error || !data) {
    return { error: error?.message ?? 'Rapor olusturulurken hata olustu.' }
  }

  revalidatePath('/raporlar')
  return { success: true, data: { reportId: data.id } }
}

export async function generateReportPdfAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const reportId = (formData.get('report_id') as string | null)?.trim()

  if (!reportId) {
    return { error: 'Rapor bulunamadi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    return { error: 'Oturum bulunamadi.' }
  }

  const serviceClient = createSupabaseServiceRoleClient()
  const { data: report, error: reportError } = await serviceClient
    .from('reports')
    .select(
      'id, title, summary, comparables, profile_id, region_id, pdf_path, created_at, profiles(full_name, headline, phone, email)'
    )
    .eq('id', reportId)
    .maybeSingle()

  if (reportError || !report) {
    return { error: reportError?.message ?? 'Rapor kaydi bulunamadi.' }
  }

  if (report.profile_id !== userId) {
    return { error: 'Bu rapor icin yetkiniz yok.' }
  }

  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([595, 842])
  const { width, height } = page.getSize()

  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.07, 0.01, 0.2),
  })

  page.drawRectangle({
    x: 36,
    y: height - 120,
    width: width - 72,
    height: 84,
    color: rgb(1, 0.82, 0.23),
  })

  page.drawText('Resital Pozitif Gayrimenkul', {
    x: 48,
    y: height - 72,
    size: 18,
    color: rgb(0.1, 0.02, 0.24),
  })

  page.drawText(report.title, {
    x: 48,
    y: height - 150,
    size: 20,
    color: rgb(1, 0.82, 0.23),
  })

  if (report.summary) {
    const summary = report.summary.slice(0, 600)
    page.drawText(summary, {
      x: 48,
      y: height - 190,
      size: 11,
      color: rgb(1, 1, 1),
      maxWidth: width - 96,
      lineHeight: 14,
    })
  }

  const comparables = Array.isArray(report.comparables)
    ? (report.comparables as Array<Record<string, unknown>>)
    : []

  if (comparables.length > 0) {
    page.drawText('Emsal Kayitlari', {
      x: 48,
      y: height - 260,
      size: 14,
      color: rgb(1, 0.82, 0.23),
    })

    const limit = Math.min(4, comparables.length)
    for (let index = 0; index < limit; index += 1) {
      const comparable = comparables[index]
      const baseY = height - 290 - index * 60
      page.drawRectangle({
        x: 48,
        y: baseY - 12,
        width: width - 96,
        height: 48,
        color: rgb(0.15, 0.05, 0.35),
      })
      page.drawText(
        `#${index + 1} ${(comparable.title as string) ?? 'Bilinmeyen'}`,
        {
          x: 60,
          y: baseY + 24,
          size: 12,
          color: rgb(1, 1, 1),
        }
      )
      page.drawText(
        `Fiyat: ${(comparable.price as string | number | undefined) ?? '-'}`,
        {
          x: 60,
          y: baseY + 8,
          size: 11,
          color: rgb(1, 0.82, 0.23),
        }
      )
      page.drawText(
        `${(comparable.address as string | undefined) ?? ''}`.slice(0, 80),
        {
          x: 60,
          y: baseY - 8,
          size: 10,
          color: rgb(0.78, 0.76, 0.84),
        }
      )
    }
  }

  if (report.profiles) {
    const advisor = report.profiles as {
      full_name: string | null
      headline: string | null
      phone: string | null
      email: string | null
    }

    const footerY = 80
    page.drawRectangle({
      x: 0,
      y: 0,
      width,
      height: 96,
      color: rgb(1, 0.82, 0.23),
    })

    page.drawText(advisor.full_name ?? 'Danisman', {
      x: 48,
      y: footerY,
      size: 14,
      color: rgb(0.1, 0.02, 0.24),
    })
    page.drawText(advisor.headline ?? 'Gayrimenkul Danismani', {
      x: 48,
      y: footerY - 16,
      size: 11,
      color: rgb(0.1, 0.02, 0.24),
    })
    page.drawText(
      `Telefon: ${advisor.phone ?? '-'}`,
      { x: 48, y: footerY - 32, size: 10, color: rgb(0.1, 0.02, 0.24) }
    )
    page.drawText(
      `E-posta: ${advisor.email ?? '-'}`,
      { x: 48, y: footerY - 46, size: 10, color: rgb(0.1, 0.02, 0.24) }
    )
  }

  const pdfBytes = await pdfDoc.save()
  const storagePath = `reports/${report.id}/${Date.now()}.pdf`

  const { error: uploadError } = await serviceClient.storage
    .from('reports')
    .upload(storagePath, pdfBytes, {
      contentType: 'application/pdf',
      upsert: true,
    })

  if (uploadError) {
    return { error: uploadError.message }
  }

  const { error: updateError } = await serviceClient
    .from('reports')
    .update({
      pdf_path: storagePath,
      status: 'delivered',
      delivered_at: new Date().toISOString(),
    })
    .eq('id', report.id)

  if (updateError) {
    return { error: updateError.message }
  }

  revalidatePath('/raporlar')
  return { success: true }
}

export async function inviteUserAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const rawEmail = (formData.get('email') as string | null)?.trim()
  const password = (formData.get('password') as string | null)?.trim()
  const fullName = (formData.get('full_name') as string | null)?.trim()
  const role = (formData.get('role') as string | null)?.trim() ?? 'agent'

  if (!rawEmail || !password) {
    return { error: 'E-posta ve geçici şifre zorunludur.' }
  }

  const email = rawEmail.toLowerCase()

  const supabase = await createSupabaseServiceRoleClient()

  const { data: createdUser, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName ?? '',
      role,
    },
  })

  if (createError || !createdUser?.user) {
    return { error: createError?.message ?? 'Kullanıcı oluşturulamadı.' }
  }

  const { user } = createdUser

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email,
      full_name: fullName ?? email,
      role,
    })

  if (profileError) {
    return { error: profileError.message }
  }

  revalidatePath('/settings')
  revalidatePath('/kullanicilar')
  return { success: true }
}

export async function updateUserAction(
  ...args: [ActionResult, FormData] | [FormData]
): Promise<ActionResult> {
  const formData = args.length === 2 ? args[1] : args[0]
  const userId = (formData.get('user_id') as string | null)?.trim()
  const fullName = (formData.get('full_name') as string | null)?.trim()
  const role = (formData.get('role') as string | null)?.trim() ?? 'agent'

  if (!userId) {
    return { error: 'Gorsel yuklenemedi.' }
  }

  const supabase = await createSupabaseServerActionClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return { error: 'Oturum bulunamadi.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    return { error: 'Sadece yoneticiler kullanici guncelleyebilir.' }
  }

  const serviceSupabase = createSupabaseServiceRoleClient()
  const updates: Record<string, unknown> = {
    role,
  }

  if (fullName && fullName.length > 0) {
    updates.full_name = fullName
  }

  const { error: profileError } = await serviceSupabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)

  if (profileError) {
    return { error: profileError.message }
  }

  try {
    await serviceSupabase.auth.admin.updateUserById(userId, {
      user_metadata: {
        full_name: fullName ?? '',
        role,
      },
    })
  } catch (error) {
    console.error('updateUserAction auth update error', error)
  }

  revalidatePath('/kullanicilar')
  revalidatePath('/settings')
  return { success: true }
}









