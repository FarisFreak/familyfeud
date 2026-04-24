import { AUDIO } from '~/config/projector'

type TrackKey = keyof typeof AUDIO.TRACKS

export function useAudioManager(basePath = AUDIO.BASE_PATH) {
  const audioCache = new Map<string, HTMLAudioElement>()

  const getTrackPath = (track: TrackKey | string) => {
    const trackName = AUDIO.TRACKS[track as TrackKey] || track
    return `${basePath}${trackName}`
  }

  const preload = (tracks: TrackKey[]) => {
    tracks.forEach(track => {
      const audio = new Audio(getTrackPath(track))
      audio.load()
      audioCache.set(track, audio)
    })
  }

  const play = async (track: TrackKey | string, volume = AUDIO.DEFAULT_VOLUME): Promise<void> => {
    const trackPath = getTrackPath(track)
    let audio = audioCache.get(trackPath)

    if (!audio) {
      audio = new Audio(trackPath)
      audioCache.set(trackPath, audio)
    }

    audio.volume = volume
    try {
      await audio.play()
    } catch (err) {
      console.error(`[Audio] Play failed [${track}]:`, err)
    }
  }

  const stop = (track: TrackKey | string) => {
    const audio = audioCache.get(getTrackPath(track))
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
  }

  const stopAll = () => {
    audioCache.forEach(audio => {
      audio.pause()
      audio.currentTime = 0
    })
  }

  return { preload, play, stop, stopAll }
}
