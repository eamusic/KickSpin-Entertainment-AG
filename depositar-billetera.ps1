<#
.SYNOPSIS
Deposita efectivo en la billetera de un usuario mediante la API local.

.DESCRIPTION
Solicita confirmacion antes de enviar el deposito. El usuario debe existir
previamente en la base de datos.

.EXAMPLE
.\depositar-billetera.ps1

.EXAMPLE
.\depositar-billetera.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'High')]
param(
    [string] $Uri = 'http://localhost:3000/wallet/cashier-deposit',
    [string] $UserId = 'user-demo-123',
    [decimal] $Amount = 50.00,
    [string] $CashierId = 'cashier-CH-01'
)

if ($Amount -le 0) {
    throw 'El monto debe ser mayor que cero.'
}

$body = @{
    userId = $UserId
    amount = $Amount
    cashierId = $CashierId
} | ConvertTo-Json

if ($PSCmdlet.ShouldProcess("$UserId por $Amount", 'Acreditar deposito en efectivo')) {
    try {
        Invoke-RestMethod `
            -Uri $Uri `
            -Method Post `
            -ContentType 'application/json' `
            -Body $body `
            -ErrorAction Stop
    }
    catch {
        $response = $_.Exception.Response
        $responseBody = $null

        if ($null -ne $response) {
            if ($null -ne $response.PSObject.Methods['GetResponseStream']) {
                $stream = $response.GetResponseStream()
                if ($null -ne $stream) {
                    $reader = [System.IO.StreamReader]::new($stream)
                    try {
                        $responseBody = $reader.ReadToEnd()
                    }
                    finally {
                        $reader.Dispose()
                    }
                }
            }
            elseif ($null -ne $response.Content) {
                $responseBody = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            }
        }

        if ($responseBody) {
            try {
                $errorData = $responseBody | ConvertFrom-Json -ErrorAction Stop
                $message = $errorData.message
                if (-not $message) {
                    $message = $responseBody
                }
            }
            catch {
                $message = $responseBody
            }

            throw "La API rechazo el deposito: $message"
        }

        throw "No se pudo completar la solicitud a '$Uri': $($_.Exception.Message)"
    }
}
