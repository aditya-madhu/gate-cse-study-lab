package com.gatestudylab.companion

import java.net.SocketTimeoutException
import kotlinx.coroutines.*
import org.junit.Assert.*
import org.junit.Test

class SyncTimeoutTest {
    @Test fun readDeadlineIsRetryable() = runBlocking {
        val failure = runCatching { timedRead(10) { delay(1000); true } }.exceptionOrNull()
        assertTrue(failure is SocketTimeoutException)
        assertTrue(timedRead(1000) { true })
    }

    @Test fun parentCancellationStillPropagates() = runBlocking {
        val failure = runCatching {
            withTimeout(10) { timedRead(5000) { delay(1000); true } }
        }.exceptionOrNull()
        assertTrue(failure is CancellationException)
    }
}
