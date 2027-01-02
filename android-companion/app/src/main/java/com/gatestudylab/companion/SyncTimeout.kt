package com.gatestudylab.companion

import java.net.SocketTimeoutException
import kotlinx.coroutines.withTimeoutOrNull

// Only this read's own deadline should trigger the worker's ordinary retry path.
internal suspend fun <T : Any> timedRead(timeoutMillis: Long, read: suspend () -> T): T =
    withTimeoutOrNull(timeoutMillis) { read() }
        ?: throw SocketTimeoutException("Progress read timed out")
