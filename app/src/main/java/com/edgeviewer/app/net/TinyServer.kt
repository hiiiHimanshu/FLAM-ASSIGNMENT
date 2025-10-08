package com.edgeviewer.app.net

import fi.iki.elonen.NanoHTTPD
import java.io.ByteArrayInputStream

class TinyServer(
    port: Int = 8081,
    private val getStatsJson: () -> String,
    private val getJpegBytes: () -> ByteArray?
) : NanoHTTPD(port) {

    override fun serve(session: IHTTPSession): Response {
        return try {
            when (session.uri) {
                "/stats" -> json(getStatsJson())
                "/frame.jpg" -> jpeg(getJpegBytes())
                "/health" -> text("ok")
                else -> notFound()
            }
        } catch (t: Throwable) {
            val r = newFixedLengthResponse(Response.Status.INTERNAL_ERROR, "text/plain", "500")
            r.addHeader("Access-Control-Allow-Origin", "*")
            r
        }
    }

    private fun json(payload: String): Response {
        val r = newFixedLengthResponse(Response.Status.OK, "application/json", payload)
        r.addHeader("Access-Control-Allow-Origin", "*")
        return r
    }

    private fun jpeg(bytes: ByteArray?): Response {
        return if (bytes == null) {
            val r = newFixedLengthResponse(Response.Status.NO_CONTENT, "text/plain", "")
            r.addHeader("Access-Control-Allow-Origin", "*")
            r
        } else {
            val r = newFixedLengthResponse(Response.Status.OK, "image/jpeg", ByteArrayInputStream(bytes), bytes.size.toLong())
            r.addHeader("Access-Control-Allow-Origin", "*")
            r
        }
    }

    private fun notFound(): Response = newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "404")
    private fun text(s: String): Response {
        val r = newFixedLengthResponse(Response.Status.OK, "text/plain", s)
        r.addHeader("Access-Control-Allow-Origin", "*")
        return r
    }
}

