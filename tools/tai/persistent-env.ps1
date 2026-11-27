function Assert-TaiPersistentNames {
    param([string[]]$Names, [string]$DeniedPattern)
    if ($Names -match $DeniedPattern) { throw 'E_PERSISTENT_OVERRIDE' }
}
