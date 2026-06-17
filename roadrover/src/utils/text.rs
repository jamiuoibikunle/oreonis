use std::io::Read;

use anyhow::Result;

use flate2::read::GzDecoder;
use tokio_util::bytes::Bytes;

pub fn decompress(t: &Bytes) -> Result<String> {
    let mut decoder = GzDecoder::new(&t[..]);
    let mut decompressed = String::new();
    decoder.read_to_string(&mut decompressed)?;

    Ok(decompressed)
}
