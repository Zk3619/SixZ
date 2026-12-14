//! The same per-title INI that zlarp's F10 menu reads and writes.
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChoiceLocalization {
    pub value: String,
    pub label: String,
}

#[derive(Debug, Clone, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingLocalization {
    pub key: String,
    pub page: String,
    pub section: String,
    pub label: String,
    pub about: String,
    pub choices: Vec<ChoiceLocalization>,
}

#[derive(Debug, Clone, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Localization {
    pub language: String,
    pub messages: std::collections::BTreeMap<String, String>,
    pub settings: Vec<SettingLocalization>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Document {
    pub path: String,
    pub text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub localization: Option<Localization>,
}

fn read_catalog(root: &Path, language: &str) -> Option<(String, BTreeMap<String, String>)> {
    let safe_tag = |tag: &str| {
        !tag.is_empty()
            && tag
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
    };
    let read = |tag: &str| -> Option<(String, BTreeMap<String, String>)> {
        if !safe_tag(tag) {
            return None;
        }
        let path = root.join("locales").join(format!("{tag}.json"));
        let bytes = std::fs::read(path).ok()?;
        if bytes.len() > 2 * 1024 * 1024 {
            return None;
        }
        let value: serde_json::Value = serde_json::from_slice(&bytes).ok()?;
        let actual_tag = value.get("tag")?.as_str()?.to_owned();
        let messages = value.get("messages")?.as_object()?;
        let messages = messages
            .iter()
            .filter_map(|(key, value)| Some((key.clone(), value.as_str()?.to_owned())))
            .collect();
        Some((actual_tag, messages))
    };

    let (tag, mut messages) = read(language).or_else(|| read("en"))?;
    if tag != "en" {
        if let Some((_, english)) = read("en") {
            for (key, value) in english {
                messages.entry(key).or_insert(value);
            }
        }
    }
    Some((tag, messages))
}

fn functional_group(key: &str, ini_page: &str) -> (&'static str, &'static str) {
    if ini_page == "performance" {
        return ("performance", "performance");
    }
    if ini_page == "subtitle" {
        return ("display", "subtitles");
    }
    if ini_page == "layer" {
        return ("performance", "cache");
    }
    if ini_page == "untested" {
        let page = if key.contains("shadow") || key.starts_with("rt_") {
            "shadows"
        } else if key.starts_with("water") || key.starts_with("volumetrics") {
            "water"
        } else if key.starts_with("tex_")
            || key.contains("lod")
            || key.contains("texture")
            || key.contains("mip")
            || key.contains("cull")
            || key.contains("decoration")
            || key == "object_detail_distance"
        {
            "textures"
        } else {
            "quality"
        };
        return (page, "untested");
    }

    match key {
        "display_mode" | "window_topmost" | "resolution" | "frame_rate" | "sync_interval" => {
            ("display", "output")
        }
        "gamma" | "exposure" => ("display", "image"),
        "hdr" | "hdr_paper_white" | "hdr_peak_nits" => ("display", "hdr"),
        "language" => ("display", "language"),
        "skip_intro" => ("display", "startup"),
        "block_ime" => ("controls", "keyboard"),
        "sensitivity" | "invert_y" | "wheel_invert" => ("controls", "mouse"),
        "first_person" | "keyboard_driving" | "vehicle_auto_center" => ("controls", "camera"),
        "controller_layout"
        | "prompts"
        | "ds_triggers"
        | "ds_trigger_strength"
        | "ds_lightbar"
        | "ds_haptics"
        | "haptics_gain" => ("controls", "pad"),
        "panel_shown" | "perf_overlay" | "panel_corner" | "panel_scale" | "panel_opacity"
        | "panel_color" => ("hud", "panels"),
        "panel_small_detail" => ("hud", "panel_small"),
        "advisor" => ("hud", "indicators"),
        "stream_budget" | "card_budget" | "nvapi_cvv" => ("memory", "memory"),
        "graphics_preset"
        | "upscaler"
        | "upscaler_mode"
        | "upscaler_sharpening"
        | "scaling_mode"
        | "dlss_preset"
        | "dlss_rr_preset"
        | "sr_backend" => ("upscaling", "upscaler"),
        "taa" | "texture_detail" => ("upscaling", "detail"),
        "frame_generation" | "frame_generator" | "fg_backend" => ("frames", "generation"),
        "mfg_unlocker" => ("frames", "compat"),
        "reflex" => ("frames", "latency"),
        "motion_blur" | "motion_blur_limit" | "motion_blur_scale" => ("frames", "blur"),
        "dlss_nr" | "dlss_nr_preset" | "dlss_nr_style" | "dlss_nr_passes" | "dlss_nr_split" => {
            ("dlss5", "dlss5_core")
        }
        "dlss_nr_intensity"
        | "dlss_nr_local_tone"
        | "dlss_nr_local_structure"
        | "dlss_nr_auto_mask"
        | "dlss_nr_skin_structure"
        | "dlss_nr_mask_blend" => ("dlss5", "dlss5_appearance"),
        "dlss_nr_blend" | "dlss_nr_mix" | "dlss_nr_depth" | "dlss_nr_mvec" => {
            ("dlss5", "dlss5_guides")
        }
        _ => ("display", "other"),
    }
}

fn localization(root: &Path, language: &str, text: &str) -> Option<Localization> {
    let (language, messages) = read_catalog(root, language)?;
    let mut settings = Vec::new();
    let mut page = String::new();
    let mut comments = Vec::new();

    for line in text.lines() {
        let trimmed = line.trim();
        if let Some(section) = trimmed
            .strip_prefix('[')
            .and_then(|value| value.strip_suffix(']'))
        {
            page = match section.trim().to_ascii_lowercase().as_str() {
                "picture" | "performance" | "untested" | "subtitle" | "layer" => {
                    section.trim().to_ascii_lowercase()
                }
                _ => String::new(),
            };
            comments.clear();
            continue;
        }
        if let Some(comment) = trimmed
            .strip_prefix(';')
            .or_else(|| trimmed.strip_prefix('#'))
        {
            comments.push(comment.trim().to_owned());
            continue;
        }
        let Some((key, _)) = trimmed.split_once('=') else {
            if !trimmed.is_empty() {
                comments.clear();
            }
            continue;
        };
        let key = key.trim();
        if page.is_empty() || key.starts_with("performance_backup_") {
            comments.clear();
            continue;
        }

        let lookup = |key: String| messages.get(&key).cloned();
        // The locale is nice to have, not a requirement: zlarp writes the
        // label and the Values line beside every option in settings.ini, so
        // even an older install with a stale locale can still build the right
        // switches and choice lists. Fall back to those comments per key.
        let description = comments
            .iter()
            .rev()
            .find(|comment| !comment.is_empty() && !comment.starts_with("Values:"))
            .map(String::as_str)
            .unwrap_or("");
        let (comment_label, comment_about) = description
            .split_once(". ")
            .unwrap_or((description, ""));
        let label = lookup(format!("setting.{key}.label"))
            .or_else(|| (!comment_label.is_empty()).then(|| comment_label.to_owned()));
        let about = lookup(format!("setting.{key}.about"))
            .or_else(|| (!comment_about.is_empty()).then(|| comment_about.to_owned()));
        let values = comments
            .iter()
            .find_map(|comment| comment.strip_prefix("Values:").map(str::trim))
            .unwrap_or("")
            .split(" Takes effect")
            .next()
            .unwrap_or("")
            .trim()
            .trim_end_matches('.');
        if label.is_some() || about.is_some() || !values.is_empty() {
            let (page, section) = functional_group(key, &page);
            let choices = values
                .split(',')
                .map(str::trim)
                .filter(|value| !value.is_empty() && !value.contains(" to "))
                .map(|value| {
                    let slug = value
                        .to_ascii_lowercase()
                        .replace(' ', "_")
                        .replace('-', "_");
                    ChoiceLocalization {
                        value: value.to_owned(),
                        label: messages
                            .get(&format!("menu.choice.{slug}"))
                            .cloned()
                            .unwrap_or_else(|| value.to_owned()),
                    }
                })
                .collect();
            settings.push(SettingLocalization {
                key: key.to_owned(),
                page: page.to_owned(),
                section: section.to_owned(),
                label: label.unwrap_or_else(|| key.to_owned()),
                about: about.unwrap_or_default(),
                choices,
            });
        }
        comments.clear();
    }

    Some(Localization {
        language,
        messages,
        settings,
    })
}

pub fn read_for_runtime(
    path: &Path,
    runtime_root: &Path,
    language: &str,
    is_zlarp: bool,
) -> Result<Document, String> {
    let mut result = read(path)?;
    if is_zlarp {
        result.localization = localization(runtime_root, language, &result.text);
    }
    Ok(result)
}

pub fn locate(root: &Path, game: &Path) -> Result<PathBuf, String> {
    let manifest = std::fs::read_to_string(game.join("MicrosoftGame.config")).unwrap_or_default();
    if let Some(id) = manifest
        .split("<TitleId>")
        .nth(1)
        .and_then(|s| s.split("</TitleId>").next())
        .and_then(|s| u32::from_str_radix(s.trim().trim_start_matches("0x"), 16).ok())
    {
        return Ok(root
            .join("data")
            .join(format!("{id:08X}"))
            .join("settings.ini"));
    }
    let files: Vec<_> = std::fs::read_dir(root.join("data"))
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path().join("settings.ini"))
        .filter(|p| p.is_file())
        .collect();
    match files.as_slice() {
        [path] => Ok(path.clone()),
        [] => Err("Start this game once to create its F10 settings.ini, then reload.".into()),
        _ => Err("Multiple title settings found and no TitleId in MicrosoftGame.config.".into()),
    }
}

pub fn read(path: &Path) -> Result<Document, String> {
    let bytes = std::fs::read(path).map_err(|e| format!("{}: {e}", path.display()))?;
    if bytes.len() > 256 * 1024 {
        return Err("settings.ini is too large to edit.".into());
    }
    let text = String::from_utf8(bytes)
        .map_err(|_| "settings.ini is not UTF-8; use F10 to edit it.".to_string())?;
    Ok(Document {
        path: path.display().to_string(),
        text,
        localization: None,
    })
}

pub fn save(path: &Path, original: &str, text: &str) -> Result<Document, String> {
    if text.len() > 256 * 1024 || text.contains('\0') {
        return Err("Invalid settings text.".into());
    }
    if read(path)?.text != original {
        return Err("F10 or another editor changed this file. Reload before saving.".into());
    }
    std::fs::write(path.with_extension("ini.bak"), original).map_err(|e| e.to_string())?;
    let temporary = path.with_extension("ini.tmp");
    std::fs::write(&temporary, text).map_err(|e| e.to_string())?;
    crate::atomic::replace(&temporary, path).map_err(|e| e.to_string())?;
    read(path)
}

pub fn save_for_runtime(
    path: &Path,
    runtime_root: &Path,
    language: &str,
    is_zlarp: bool,
    original: &str,
    text: &str,
) -> Result<Document, String> {
    let mut result = save(path, original, text)?;
    if is_zlarp {
        result.localization = localization(runtime_root, language, &result.text);
    }
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    #[test]
    fn ini_changes_keep_a_backup_and_reject_a_stale_f10_snapshot() {
        let root = std::env::temp_dir().join(format!(
            "sixm-game-ini-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(&root).unwrap();
        let path = root.join("settings.ini");
        std::fs::write(&path, "original=1\n").unwrap();
        let saved = save(&path, "original=1\n", "launcher=2\n").unwrap();
        assert_eq!(saved.text, "launcher=2\n");
        assert_eq!(
            std::fs::read_to_string(path.with_extension("ini.bak")).unwrap(),
            "original=1\n"
        );
        std::fs::write(&path, "f10=3\n").unwrap();
        assert!(save(&path, &saved.text, "overwritten=4\n")
            .unwrap_err()
            .contains("F10"));
        assert_eq!(std::fs::read_to_string(&path).unwrap(), "f10=3\n");
        let _ = std::fs::remove_dir_all(root);
    }

    #[test]
    fn title_id_selects_the_matching_settings_even_when_other_titles_exist() {
        let root = std::env::temp_dir().join(format!(
            "sixm-title-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let game = root.join("game");
        std::fs::create_dir_all(root.join("data/00000001")).unwrap();
        std::fs::create_dir_all(root.join("data/00000002")).unwrap();
        std::fs::create_dir_all(&game).unwrap();
        std::fs::write(
            game.join("MicrosoftGame.config"),
            "<TitleId>0x00000002</TitleId>",
        )
        .unwrap();
        assert_eq!(
            locate(&root, &game).unwrap(),
            root.join("data/00000002/settings.ini")
        );
        let _ = std::fs::remove_dir_all(root);
    }

    #[test]
    fn localization_reads_the_selected_install_locale_without_running_the_game() {
        let root = std::env::temp_dir().join(format!(
            "sixm-game-locales-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let locales = root.join("locales");
        std::fs::create_dir_all(&locales).unwrap();
        std::fs::write(
            locales.join("en.json"),
            r#"{"tag":"en","messages":{"menu.page.picture":"Picture","setting.resolution.label":"Resolution","setting.resolution.about":"Output size","menu.choice.default":"Default"}}"#,
        )
        .unwrap();
        std::fs::write(
            locales.join("zh-CN.json"),
            r#"{"tag":"zh-CN","messages":{"menu.page.picture":"画面","setting.resolution.label":"分辨率","setting.resolution.about":"输出尺寸","menu.choice.default":"默认"}}"#,
        )
        .unwrap();
        let ini = "[picture]\n; Values: default, 1920x1080.\nresolution=default\n";
        let result = localization(&root, "zh-CN", ini).unwrap();
        assert_eq!(result.language, "zh-CN");
        assert_eq!(result.messages["menu.page.picture"], "画面");
        assert_eq!(result.settings.len(), 1);
        assert_eq!(result.settings[0].label, "分辨率");
        assert_eq!(result.settings[0].page, "display");
        assert_eq!(result.settings[0].section, "output");
        assert_eq!(result.settings[0].about, "输出尺寸");
        assert_eq!(result.settings[0].choices[0].label, "默认");
        assert_eq!(result.settings[0].choices[1].label, "1920x1080");
        let _ = std::fs::remove_dir_all(root);
    }

    #[test]
    fn functional_groups_follow_the_new_menu_categories() {
        assert_eq!(
            functional_group("block_ime", "picture"),
            ("controls", "keyboard")
        );
        assert_eq!(
            functional_group("dlss_nr_local_tone", "picture"),
            ("dlss5", "dlss5_appearance")
        );
        assert_eq!(
            functional_group("async_compute_enabled", "performance"),
            ("performance", "performance")
        );
        assert_eq!(
            functional_group("rt_local_shadows", "untested"),
            ("shadows", "untested")
        );
        assert_eq!(
            functional_group("texture_distance_hd_models", "untested"),
            ("textures", "untested")
        );
        assert_eq!(
            functional_group("water_quality", "untested"),
            ("water", "untested")
        );
        assert_eq!(
            functional_group("lighting_quality", "untested"),
            ("quality", "untested")
        );
        assert_eq!(
            functional_group("game_subtitles", "subtitle"),
            ("display", "subtitles")
        );
        assert_eq!(
            functional_group("pipeline_cache_dir", "layer"),
            ("performance", "cache")
        );
    }

    #[test]
    fn localization_builds_widgets_from_ini_comments_when_locale_is_stale() {
        let root = std::env::temp_dir().join(format!(
            "sixm-game-locales-comments-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let locales = root.join("locales");
        std::fs::create_dir_all(&locales).unwrap();
        std::fs::write(
            locales.join("en.json"),
            r#"{"tag":"en","messages":{"menu.choice.on":"On"}}"#,
        )
        .unwrap();
        let ini = "[subtitle]\n\
                   ; Game subtitles. Show them.\n\
                   ; Values: default, off, on. Takes effect at the next start.\n\
                   game_subtitles = on\n\
                   [layer]\n\
                   ; Folders. Where pipelines go.\n\
                   pipeline_cache_dir = default\n";
        let result = localization(&root, "en", ini).unwrap();
        let by_key: BTreeMap<_, _> = result.settings.iter().map(|s| (s.key.as_str(), s)).collect();
        let subtitles = by_key["game_subtitles"];
        assert_eq!(subtitles.label, "Game subtitles");
        assert_eq!(subtitles.about, "Show them.");
        assert_eq!(subtitles.page, "display");
        assert_eq!(subtitles.section, "subtitles");
        assert_eq!(
            subtitles.choices.iter().map(|c| c.value.as_str()).collect::<Vec<_>>(),
            ["default", "off", "on"]
        );
        assert_eq!(subtitles.choices[2].label, "On");
        let folder = by_key["pipeline_cache_dir"];
        assert_eq!(folder.label, "Folders");
        assert_eq!(folder.page, "performance");
        assert_eq!(folder.section, "cache");
        std::fs::remove_dir_all(root).unwrap();
    }
}
