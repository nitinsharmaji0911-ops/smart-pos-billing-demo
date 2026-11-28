Add-Type -AssemblyName System.Drawing

function Generate-Icon([int]$size, [string]$outputPath) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Dark background with rounded effect
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 23, 42)) # #0f172a
    $g.FillRectangle($bgBrush, 0, 0, $size, $size)

    # Gradient circle in the center
    $center = $size / 2
    $radius = $size * 0.42
    $rect = New-Object System.Drawing.RectangleF(($center - $radius), ($center - $radius), ($radius * 2), ($radius * 2))
    
    $gradBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(249, 115, 22), # Orange #f97316
        [System.Drawing.Color]::FromArgb(59, 130, 246), # Blue #3b82f6
        45.0
    )
    $g.FillEllipse($gradBrush, $rect)

    # Inner dark disc
    $innerRadius = $size * 0.36
    $innerRect = New-Object System.Drawing.RectangleF(($center - $innerRadius), ($center - $innerRadius), ($innerRadius * 2), ($innerRadius * 2))
    $innerBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 36, 56))
    $g.FillEllipse($innerBrush, $innerRect)

    # Text "I&F" or "POS"
    $fontFamily = New-Object System.Drawing.FontFamily("Arial")
    $fontSize = [float]($size * 0.22)
    $font = New-Object System.Drawing.Font($fontFamily, $fontSize, [System.Drawing.FontStyle]::Bold)
    $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

    $textRect = New-Object System.Drawing.RectangleF(0, ($size * 0.15), $size, ($size * 0.45))
    $g.DrawString("I&F", $font, $textBrush, $textRect, $sf)

    # Subtext "POS"
    $subFontSize = [float]($size * 0.12)
    $subFont = New-Object System.Drawing.Font($fontFamily, $subFontSize, [System.Drawing.FontStyle]::Bold)
    $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(251, 146, 60))
    $subRect = New-Object System.Drawing.RectangleF(0, ($size * 0.58), $size, ($size * 0.25))
    $g.DrawString("POS", $subFont, $subBrush, $subRect, $sf)

    $bmp.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Generated: $outputPath ($size x $size)"
}

$pub = "e:\anti\billing software\public"
Generate-Icon 192 "$pub\icon-192.png"
Generate-Icon 512 "$pub\icon-512.png"
Generate-Icon 180 "$pub\apple-touch-icon.png"
